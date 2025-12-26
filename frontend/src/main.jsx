import React from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { Provider } from 'react-redux';
import store from './Store/slices/store.js';
import './index.css';
import App from './App.jsx';
import AskAi from './components/AskAi/AskAi.jsx';
import Models from './components/Models/Models.jsx';
import VideoGeneration from './components/Dashboard/VideoGeneration/VideoGeneration.jsx';
import Modules from './components/Modules/ModuleMain.jsx';
import Reports from './components/Reports/ReportMain.jsx';
import Notifications from './components/Notifications/Notifications.jsx';
import TrustCenter from './components/TrustCenter/TrustCenter.jsx';
import Settings from './components/Settings/Settings.jsx';
import ResearchModule from './components/Dashboard/ResearchLiterature/Research.jsx';
import IPModule from './components/Dashboard/IPManagement/IPModule.jsx';
import PostMarketModule from './components/Dashboard/PostMarketSupport/PostMarket.jsx';
import DeviceIntegrationModule from './components/Dashboard/DeviceIntegration/DeviceIntegration.jsx';
import ClinicianSupportModule from './components/Dashboard/ClinicalProtocal/clinicalProtocal.jsx';
import PatientCareModule from './components/Dashboard/RealTimePatient/PatientCare.jsx';
import CodingReimbursementModule from './components/Dashboard/AutomatedCoding/Coding.jsx';
import TrialManagementModule from './components/Dashboard/TrialDataManagement/TrialManagement.jsx';
import ProtocolDesignModule from './components/Dashboard/ClinicalProtocal/clinicalProtocal.jsx';
import EndpointAnalyticsModule from './components/Dashboard/EndpointBenchmarking/Endpoint.jsx';
import PredictiveEndpointModule from './components/Dashboard/PredictiveDashboard/PredictiveDashboard.jsx';
import UploadDocuments from './components/UploadDcouments/UploadDocuments.jsx';
import Login from './components/Login/Login.jsx';
import PrivateRoute from './components/Auth/PrivateRoute.jsx';
import AppHydrateAuth from './AppHydrateAuth';
import HydrationProvider from './HydrationProvider';
import CreateModel from './components/Models/CreateModel.jsx';
import Signup from './components/Layout/Signup/Signup.jsx';
import RfiRfpModal from './components/Dashboard/RFI/Rfi.jsx';
import ForgetPasswordViaEmail from './components/ForgetPassword/ForgetPasswordViaEmail.jsx';
import AddDataSources from './components/AddDataSources/AddDataSources.jsx';
const router = createBrowserRouter([
  {
    path: '/login',
    element: <Login />,
  },
  {
    path: '/signup',
    element: <Signup/>
  },
  {
    path: '/',
    children: [
      {
        path: '/',
        element: <AppHydrateAuth />, // Keep Redux hydrated globally
        children: [
          { path: '/', element: <Modules /> },
          { path: '/modules', element: <Modules /> },
          { path: '/ask-ai', element: <AskAi /> },
          { path: '/models', element: <Models /> },
          { path: '/video-generation', element: <VideoGeneration /> },
          { path: '/module-01', element: <ResearchModule/> },
          { path: '/module-02', element: <ProtocolDesignModule/> },
          { path: '/module-03', element: <TrialManagementModule/> },
          { path: '/module-04', element: <EndpointAnalyticsModule /> },
          { path: '/module-06', element: <CodingReimbursementModule /> },
          { path: '/module-07', element: <PatientCareModule /> },
          // { path: '/module-08', element: <ClinicianSupportModule/> },
          { path: '/module-09', element: <DeviceIntegrationModule /> },
          { path: '/module-10', element: <PostMarketModule /> },
          { path: '/module-11', element: <IPModule/> },
          { path: '/RfpRfiModule', element: <RfiRfpModal/> },
          { path: '/reports', element: <Reports /> },
          { path: '/notifications', element: <Notifications /> },
          { path: '/trust-center', element: <TrustCenter /> },
          { path: '/settings', element: <Settings /> },
          { path: '/predictive', element: <PredictiveEndpointModule/> },
          { path: '/create-model', element: <CreateModel/> },
          { path: '/upload-documents', element: <UploadDocuments /> },
          { path: '/dataSources', element: <AddDataSources /> },
          { path: '/forget-password-email', element: <ForgetPasswordViaEmail/> }
        ]
      },
    ]
  },
], {
  future: {
    v7_startTransition: true
  }
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Provider store={store}>
      <HydrationProvider>
        <RouterProvider router={router} />
      </HydrationProvider>
    </Provider>
  </React.StrictMode>,
);




