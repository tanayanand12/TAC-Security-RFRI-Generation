// src/store/store.js
import { configureStore } from '@reduxjs/toolkit';
import authSlice from './authSlice';
import researchSlice from './researchSlice';
import protocolSlice from './protocolSlice';
import trialSlice from './trialSlice';
import endpointSlice from './endpointSlice';
import predictiveSlice from './predictiveSlice';
import patientSlice from './patientSlice';
import deviceSlice from './deviceSlice';
import supportSlice from './supportSlice';
import ipSlice from './ipSlice';
import videoSlice from './videoSlice';
import aiChatSlice from './aiChatSlice';
import modelsSlice from './modelsSlice';
import sharepointReducer from './sharepointSlice';
import googledriveReducer from './googledriveSlice';
import onedriveReducer from './onedriveSlice';
import credentialsReducer from './credentialsSlice';
import superModelReducer from './superModelSlice';
import rfiReducer from './rfiSlice';

export const store = configureStore({
  reducer: {
    auth: authSlice.reducer,
    research: researchSlice.reducer,
    protocol: protocolSlice.reducer,
    trial: trialSlice.reducer,
    endpoint: endpointSlice.reducer,
    predictive: predictiveSlice.reducer,
    patient: patientSlice.reducer,
    device: deviceSlice.reducer,
    support: supportSlice.reducer,
    ip: ipSlice.reducer,
    video: videoSlice.reducer,
    aiChat: aiChatSlice.reducer,
    models: modelsSlice.reducer,
    sharepoint: sharepointReducer,
    googledrive: googledriveReducer,
    onedrive: onedriveReducer,
    credentials: credentialsReducer,
    superModel: superModelReducer,
    rfi: rfiReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE']
      }
    })
});

export default store;