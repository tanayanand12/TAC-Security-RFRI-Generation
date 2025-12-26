import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import AWSIcon from '../../assets/images/ModelsV2/AWSIconV2.svg';
import AZUREIcon from '../../assets/images/ModelsV2/AzureIconV2.svg';
import DropboxIcon from '../../assets/images/ModelsV2/DropboxIconV2.svg';
import OnedriveIcon from '../../assets/images/ModelsV2/DropboxIconV2.svg';
import GoogleDriveIcon from '../../assets/images/ModelsV2/DropboxIconV2.svg';
import LocalIcon from '../../assets/images/ModelsV2/LocalIconV2.svg';
import GoogleCloudIcon from '../../assets/images/ModelsV2/GoogleCloudIconV2.svg';
import SharepointIcon from '../../assets/ConnectionsImgV2/SharepointImgV2.png';
import RefreshIcon from '../../assets/images/ModelsV2/RefreshIconV2.svg';
import SearchIcon from '../../assets/images/ModelsV2/SearchIconV2.svg';
import AddModelIcon from '../../assets/images/ModelsV2/AddModelIconV2.svg';
import SuperModelIcon from '../../assets/images/ModelsV2/SuperModelLogo.svg'
import DotIcon from '../../assets/images/ModelsV2/DotIconV2.svg';
import { performPostRequest } from "../../services/sendRequet.service";
import { useSelector, useDispatch } from 'react-redux';
import { deleteModel, updateDatasetStatus, fetchModelsByEmail } from '../../Store/slices/modelsSlice';
import CustomAlert from '../Common/CustomAlert';
import ConfirmAlert from '../Common/ConfirmAlert';

const API_ENDPOINT = 'user/getmodel';

const ModelDashboard = () => {
  // Use Redux Toolkit slice state
  const userModels = useSelector(state => state.models.userModels ?? []);
  const [search, setSearch] = useState('');
  const [visibleOptions, setVisibleOptions] = useState({});
  const [showCheckboxes, setShowCheckboxes] = useState(false);
  const [selectedModels, setSelectedModels] = useState(new Set());
  const [loadingStates, setLoadingStates] = useState({});
  const [untrainedModels, setUntrainedModels] = useState([]);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showAlert, setShowAlert] = useState({ show: false, message: '' });
  const [modelToDelete, setModelToDelete] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const dropdownRef = useRef(null);

  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();

  // Fetch models from Redux store when component mounts
  useEffect(() => {
    if (user?.email) {
      dispatch(fetchModelsByEmail(user.email));
    }
  }, [dispatch, user?.email]);

  // Update untrained models based on Redux state
  useEffect(() => {
    const untrained = userModels.filter((model) => !model.trained).map((model) => model.dataset);
    setUntrainedModels(untrained);
  }, [userModels]);
  useEffect(() => {
    const intervalId = setInterval(() => {
      if (untrainedModels.length > 0 && user?.email) {
        // Refresh model list in Redux store
        dispatch(fetchModelsByEmail(user.email));
      }
    }, 5000);
    return () => clearInterval(intervalId);
  }, [untrainedModels, dispatch, user?.email]);


  const filteredModels = (userModels ?? []).filter((model) =>
    model.modelName ? model.modelName.toLowerCase().includes(search.toLowerCase()) : false
  );

  const getIconByProvider = (dataSource) => {
    switch (dataSource) {
      case 'AWS':
        return <img className='mt-1' src={AWSIcon} alt="AWS" />;
      case 'LOCAL':
        return <img src={LocalIcon} alt="Local" />;
      case 'GCP':
        return <img src={GoogleCloudIcon} alt="Google Cloud" />;
      case 'AZURE':
        return <img src={AZUREIcon} alt="AZURE" />;
      case 'DROPBOX':
        return <img src={DropboxIcon} alt="Dropbox" />;
      case 'ONEDRIVE':
        return <img src={OnedriveIcon} alt="Onedrive" width={28} />;
      case 'GOOGLEDRIVE':
        return <img src={GoogleDriveIcon} alt="Googledrive" width={28} />;
      case 'SHAREPOINT':
        return <img src={SharepointIcon} alt="Sharepoint" width={28} />;
      case 'SUPERMODEL':
        return <img src={SuperModelIcon} alt="Supermodel" width={28} />;
      default:
        return null;
    }
  };

  const handleOptionsToggle = (dataset) => {
    setVisibleOptions((prev) => ({ ...prev, [dataset]: !prev[dataset] }));
  };

  const handleDeleteModel = (dataset) => {
    setModelToDelete(dataset);
    setShowConfirm(true);
  };

  const confirmDeleteModel = async () => {
    if (!modelToDelete) return;
    try {
      await dispatch(deleteModel(modelToDelete));
      // Refetch models after deletion
      if (user?.email) dispatch(fetchModelsByEmail(user.email));
      setShowAlert({ show: true, message: 'Model deleted successfully.' });
    } catch (error) {
      setShowAlert({ show: true, message: 'Failed to delete model. Please try again.' });
      console.error('Error deleting model:', error);
    } finally {
      setShowConfirm(false);
      setModelToDelete(null);
    }
  };

  const handleModelSelect = (dataset) => {
    const updatedSelection = new Set(selectedModels);
    if (updatedSelection.has(dataset)) {
      updatedSelection.delete(dataset);
    } else {
      updatedSelection.add(dataset);
    }
    setSelectedModels(updatedSelection);

    setShowCheckboxes(updatedSelection.size > 0);
    setVisibleOptions((prev) => ({ ...prev, [dataset]: false }));
  };

  const handleDeleteSelectedModels = () => {
    setShowDeleteConfirm(true);
  };
  const confirmDeleteSelectedModels = async () => {
    try {
      for (let model of selectedModels) {
        await dispatch(deleteModel(model));
      }
      // Refetch models after deletion
      if (user?.email) dispatch(fetchModelsByEmail(user.email));
      setSelectedModels(new Set());
      setShowCheckboxes(false);
      setShowAlert({ show: true, message: 'Selected models deleted successfully.' });
    } catch (error) {
      setShowAlert({ show: true, message: 'Failed to delete selected models. Please try again.' });
      console.error('Error deleting selected models:', error);
    } finally {
      setShowDeleteConfirm(false);
    }
  };
  const handleRetrain = (dataset) => {
    setLoadingStates((prev) => ({ ...prev, [dataset]: true }));
    dispatch(updateDatasetStatus(dataset))
      .then(() => {
        const intervalId = setInterval(async () => {
          try {
            const response = await performPostRequest(API_ENDPOINT, { 'email': user.email });
            const updatedModel = response.find((model) => model.dataset === dataset);
            if (updatedModel && updatedModel.trained) {
              setLoadingStates((prev) => ({ ...prev, [dataset]: false }));
              clearInterval(intervalId);
              setShowAlert({ show: true, message: 'Model retrained successfully.' });
            }
          } catch (error) {
            clearInterval(intervalId);
            setShowAlert({ show: true, message: 'Error checking model status.' });
            console.error("Error checking model status:", error);
          }
        }, 5000);
      })
      .catch((error) => {
        setShowAlert({ show: true, message: 'Error starting retrain process.' });
        console.error("Error starting retrain process:", error);
        setLoadingStates((prev) => ({ ...prev, [dataset]: false }));
      });
  };

  const handleRetrainSelectedModels = async () => {
    for (let model of selectedModels) {
      handleRetrain(model);
      setSelectedModels(new Set());
      setShowCheckboxes(false);
    }
  };

  const isSelected = (dataset) => selectedModels.has(dataset);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setVisibleOptions({}); // Close all dropdowns
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [dropdownRef]);

  return (
    <div className='flex'>
      
      <div className='w-full py-8 h-screen'>
        
        <div className='mx-4 lg:mx-[42px]'>
          <h2 className='text-xl lg:text-[34px] lg:leading-[46px] text-[#0068E5] font-semibold mt-10 lg:mt-auto'>Models</h2>
          <div className='flex flex-wrap items-center gap-4 mt-4 lg:mt-8 mb-6 lg:mb-[50px]'>
            {!showCheckboxes && ( // Hide search bar and refresh button when checkboxes are visible
              <>
                <div className='flex items-center gap-3 border border-[#0068E5] rounded-lg px-4 py-[6px]'>
                  <img src={SearchIcon} alt="" />
                  <input
                    className=' outline-none'
                    type="text"
                    placeholder="Search Model"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <img
                  className='py-[10px] px-[11px] border border-[#0068E5] rounded-lg cursor-pointer'
                  src={RefreshIcon}
                  alt=""
                  onClick={() => setSearch('')}
                />
              </>
            )}
            {/* Show Delete Selected Models Button */}
            {selectedModels.size > 0 && (
              <div className='flex gap-5'>
                <button className='text-sm text-[#EEF5FD] font-semibold py-[9px] px-6 rounded-md bg-[#0068E5] hover:bg-[#0053B7]' onClick={handleRetrainSelectedModels}>Retrain</button>
                <button className='text-sm text-[#EEF5FD] font-semibold py-[9px] px-6 rounded-md bg-[#0068E5] hover:bg-[#0053B7]' onClick={handleDeleteSelectedModels} > Delete </button>
              </div>
            )}
          </div>
          <div className='flex flex-wrap items-center gap-5 lg:gap-12'>
            <Link to="/create-model" className='flex justify-center items-center gap-3 p-[10px] lg:p-[14px] border-2 border-dashed border-[#0068E5] rounded-xl cursor-pointer bg-[#CCE1FA] min-w-[150px] max-w-[170px] lg:max-w-[266px] w-full'>
              <img className='w-3 lg:w-auto' src={AddModelIcon} alt="" />
              <p className='text-sm lg:text-xl text-[#020F20]'>New Model</p>
            </Link>
            {/* <Link to="/user/super-model" className='flex justify-center items-center gap-3 p-[10px] lg:p-[14px] border-2 border-dashed border-[#0068E5] rounded-xl cursor-pointer bg-[#CCE1FA] min-w-[150px] max-w-[170px] lg:max-w-[266px] w-full'>
              <img className='w-3 lg:w-auto' src={AddModelIcon} alt="" />
              <p className='text-sm lg:text-xl text-[#020F20]'>super Model</p>
            </Link> */}
            {filteredModels.length > 0 ? (
              filteredModels.map((model) => (
                <div key={model.dataset} className='relative flex justify-between gap-4 items-center p-3 lg:p-[18px] border-dashed rounded-xl cursor-pointer shadow-[0px_7px_29px_0px_#64646F33] min-w-[150px] max-w-[170px] lg:max-w-[266px] w-full'>
                  <div className='flex gap-4'>
                    {showCheckboxes && (// Conditionally render checkboxes
                      <input
                        type="checkbox"
                        checked={isSelected(model.dataset)}
                        onChange={() => handleModelSelect(model.dataset)}
                      />
                    )}
                    {getIconByProvider(model.dataSource)}
                    <div className='font-bold ml-[10px]'>{model.modelName}</div>
                  </div>
                  {/* Hide dot icon when checkboxes are visible */}
                  {!showCheckboxes && (
                    <div className='cursor-pointer' onClick={() => handleOptionsToggle(model.dataset)}>
                      <img src={DotIcon} alt="" />
                    </div>
                  )}
                  {visibleOptions[model.dataset] && (
                    <div ref={dropdownRef} className='absolute top-16 z-10 right-0 w-[189px] p-3 rounded-xl shadow-[0px_7px_29px_0px_#64646F33]'>
                      <div className='text-[16px] leading-[21px] font-[#020F20] px-4 py-2 border-b border-[#BBBBBB] text-[#020F20] mb-2 cursor-pointer' onClick={() => handleModelSelect(model.dataset)}>Select Model</div>
                      {/* <div className='text-[16px] leading-[21px] font-[#020F20] px-4 py-2 border-b border-[#BBBBBB] cursor-pointer'> Start New Chat </div> */}
                      {model.trained && (<div className='text-[16px] leading-[21px] font-[#020F20] px-4 py-2 border-b border-[#BBBBBB] cursor-pointer' onClick={() => handleRetrain(model.dataset)}>{loadingStates[model.dataset] ? 'Training...' : 'Retrain Model'}</div>)}
                      <div className='text-[16px] leading-[21px] font-[#020F20] px-4 py-2 border-b border-[#BBBBBB] text-[#E63946] cursor-pointer' onClick={() => handleDeleteModel(model.dataset)}>Delete Model</div>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div>No models found</div>
            )}
          </div>
          {showConfirm && (
            <ConfirmAlert
              onConfirm={confirmDeleteModel}
              onCancel={() => setShowConfirm(false)}
              onClose={() => setShowConfirm(false)}
              message={`Are you sure you want to delete the model?`}
              isOpen={showConfirm}
            />
          )}
          {showDeleteConfirm && (
            <ConfirmAlert
              onConfirm={confirmDeleteSelectedModels}
              onCancel={() => setShowDeleteConfirm(false)}
              onClose={() => setShowDeleteConfirm(false)}
              message={`Are you sure you want to delete the selected models?`}
              isOpen={showDeleteConfirm}
            />
          )}

          {showAlert.show && (
            <CustomAlert
              message={showAlert.message}
              onClose={() => setShowAlert({ show: false, message: '' })}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default ModelDashboard;
