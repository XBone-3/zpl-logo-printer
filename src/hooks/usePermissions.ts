import { useCallback } from 'react';
import {
  requestBluetoothPermissions as requestBluetoothPermissionsService,
  requestCameraPermission as requestCameraPermissionService,
} from '../services/PermissionsService';

export function useCameraPermission() {
  const requestCameraPermission = useCallback(requestCameraPermissionService, []);
  return { requestCameraPermission };
}

export function useBluetoothPermission() {
  const requestBluetoothPermissions = useCallback(requestBluetoothPermissionsService, []);
  return { requestBluetoothPermissions };
}
