import { PermissionsAndroid, Platform } from 'react-native';
import {
  requestBluetoothPermissions,
  requestCameraPermission,
} from '../../src/services/PermissionsService';

type RequestMultipleResult = Awaited<
  ReturnType<typeof PermissionsAndroid.requestMultiple>
>;

/** RN's requestMultiple() is typed to return every known Permission key,
 * even though it only ever resolves the ones actually requested - this
 * narrows the test double back down to just those two keys. */
function mockBluetoothResults(
  scan: string,
  connect: string,
): RequestMultipleResult {
  return {
    [PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN]: scan,
    [PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT]: connect,
  } as unknown as RequestMultipleResult;
}

describe('PermissionsService', () => {
  const originalPlatformOS = Platform.OS;

  afterEach(() => {
    Platform.OS = originalPlatformOS;
    jest.restoreAllMocks();
  });

  describe('requestCameraPermission', () => {
    it('resolves true without checking native permissions on iOS', async () => {
      Platform.OS = 'ios';
      const checkSpy = jest.spyOn(PermissionsAndroid, 'check');

      await expect(requestCameraPermission()).resolves.toBe(true);
      expect(checkSpy).not.toHaveBeenCalled();
    });

    it('resolves true immediately when already granted on Android', async () => {
      Platform.OS = 'android';
      jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(true);
      const requestSpy = jest.spyOn(PermissionsAndroid, 'request');

      await expect(requestCameraPermission()).resolves.toBe(true);
      expect(requestSpy).not.toHaveBeenCalled();
    });

    it('requests the permission and resolves true when the user grants it', async () => {
      Platform.OS = 'android';
      jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(false);
      jest
        .spyOn(PermissionsAndroid, 'request')
        .mockResolvedValue(PermissionsAndroid.RESULTS.GRANTED);

      await expect(requestCameraPermission()).resolves.toBe(true);
    });

    it('resolves false when the user denies the permission', async () => {
      Platform.OS = 'android';
      jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(false);
      jest
        .spyOn(PermissionsAndroid, 'request')
        .mockResolvedValue(PermissionsAndroid.RESULTS.DENIED);

      await expect(requestCameraPermission()).resolves.toBe(false);
    });
  });

  describe('requestBluetoothPermissions', () => {
    it('resolves true without checking native permissions on iOS', async () => {
      Platform.OS = 'ios';
      const requestMultipleSpy = jest.spyOn(PermissionsAndroid, 'requestMultiple');

      await expect(requestBluetoothPermissions()).resolves.toBe(true);
      expect(requestMultipleSpy).not.toHaveBeenCalled();
    });

    it('resolves true when both BLUETOOTH_SCAN and BLUETOOTH_CONNECT are granted', async () => {
      Platform.OS = 'android';
      jest
        .spyOn(PermissionsAndroid, 'requestMultiple')
        .mockResolvedValue(
          mockBluetoothResults(
            PermissionsAndroid.RESULTS.GRANTED,
            PermissionsAndroid.RESULTS.GRANTED,
          ),
        );

      await expect(requestBluetoothPermissions()).resolves.toBe(true);
    });

    it('resolves false when only one of the two permissions is granted', async () => {
      Platform.OS = 'android';
      jest
        .spyOn(PermissionsAndroid, 'requestMultiple')
        .mockResolvedValue(
          mockBluetoothResults(
            PermissionsAndroid.RESULTS.GRANTED,
            PermissionsAndroid.RESULTS.DENIED,
          ),
        );

      await expect(requestBluetoothPermissions()).resolves.toBe(false);
    });

    it('resolves false when both permissions are denied', async () => {
      Platform.OS = 'android';
      jest
        .spyOn(PermissionsAndroid, 'requestMultiple')
        .mockResolvedValue(
          mockBluetoothResults(
            PermissionsAndroid.RESULTS.DENIED,
            PermissionsAndroid.RESULTS.DENIED,
          ),
        );

      await expect(requestBluetoothPermissions()).resolves.toBe(false);
    });
  });
});
