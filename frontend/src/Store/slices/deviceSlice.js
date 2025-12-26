import { createSlice } from '@reduxjs/toolkit';

const deviceSlice = createSlice({
  name: 'device',
  initialState: {
    connectedDevices: [],
    dataStreams: [],
    iotHubs: [],
    loading: false,
    error: null
  },
  reducers: {
    fetchStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    fetchSuccess: (state, action) => {
      state.loading = false;
      Object.assign(state, action.payload);
    },
    fetchFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    updateDeviceStatus: (state, action) => {
      const { deviceId, status } = action.payload;
      const device = state.connectedDevices.find(d => d.id === deviceId);
      if (device) {
        device.status = status;
      }
    }
  }
});

export default deviceSlice;
export const deviceActions = deviceSlice.actions;
