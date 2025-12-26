import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import LeftArrow from "../../assets/ConnectionsImgV2/LeftArrowImgV2.png";
import Floder from '../../assets/ConnectionsImgV2/FloderImgV2.png';
import Button from '../../components/Common/Button';
import { fetchCredentials, fetchBuckets, resetBuckets, fetchSharePointFolders } from '../../Store/slices/credentialsSlice';
import { createNewModel, performPostRequest, uploadSingFile } from "../../services/sendRequet.service";
import { fetchAllCredentials } from '../../Store/slices/superModelSlice';

const CreateModel = () => {
    const [path, setPath] = useState('');
    const [modelName, setModelName] = useState('');
    const [connection, setConnection] = useState('');
    const [bucket, setBucket] = useState('');
    const [error, setError] = useState({ error: false, text: '' });
    const [isLoading, setIsLoading] = useState(false);
    const [accessToken, setAccessToken] = useState('');
    const [folderPath, setFolderPath] = useState('');
    const [containerName, setContainerName] = useState('');
    const [folderName, setFolderName] = useState('');
    const [dirHandle, setDirHandle] = useState(null);
    const [availableConnections, setAvailableConnections] = useState(['LOCAL', 'DROPBOX', 'SUPERMODEL']);
    const [credentialsFetched, setCredentialsFetched] = useState(false);
    const [modelNameError, setModelNameError] = useState("");
    const [isFileSizeModal, setIsFileSizeModal] = useState(false);
    const [isFileTypeModal, setIsFileTypeModal] = useState(false);
    const [currentStep, setCurrentStep] = useState(0);
    const [resolvePromise, setResolvePromise] = useState(null);
    const [folders, setFolders] = useState([]);
    const [selectedFolder, setSelectedFolder] = useState('');
    const [folderLoading, setFolderLoading] = useState(false);
    const [sharepointCredentials, setSharepointCredentials] = useState(null);
    
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const { user } = useSelector((state) => state.auth);
    const email = user?.email;
    const credentials = useSelector((state) => state.credentials.credentials);
    const AllCredentials = useSelector((state) => state.superModel.Allcredentials);
    const buckets = useSelector((state) => state.credentials.buckets);
    const bucketError = useSelector((state) => state.credentials.error);

    // Initial credentials fetch
    useEffect(() => {
        if (!email) return;
        dispatch(fetchAllCredentials(email));
    }, [email, dispatch]);

    useEffect(() => {
        if (connection === 'SUPERMODEL') {
            console.log('SuperModel Credentials:', AllCredentials);
        }
    }, [connection, AllCredentials]);

    const validateModelName = (name) => {
        const result = {
            isValid: true,
            message: ""
        };
        if (!name || name.trim() === "") {
            result.isValid = false;
            result.message = "Model name cannot be empty";
            return result;
        }
        if (name.length > 12) {
            result.isValid = false;
            result.message = "Model name must not exceed 12 characters";
            return result;
        }
        if (/[0-9]/.test(name)) {
            result.isValid = false;
            result.message = "Model name cannot contain numbers";
            return result;
        }
        if (/[^a-zA-Z\s]/.test(name)) {
            result.isValid = false;
            result.message = "Model name cannot contain special characters";
            return result;
        }
        return result;
    };

    // Fetch credentials when user changes
    useEffect(() => {
        if (!user || !email || !connection) return;
        
        if (connection !== 'SUPERMODEL') {
            console.log('About to fetch credentials for:', { email, dataSource: connection });
            
            dispatch(fetchCredentials({ email, dataSource: connection }))
                .unwrap()
                .then((result) => {
                    console.log('Credentials fetched successfully for', connection, ':', result);
                    
                    // Store SharePoint credentials locally to prevent loss
                    if (connection === 'SHAREPOINT') {
                        setSharepointCredentials(result);
                    }
                })
                .catch((error) => {
                    console.error('Error fetching credentials for', connection, ':', error);
                    if (connection === 'SHAREPOINT') {
                        setSharepointCredentials(null);
                    }
                });
        } else if (connection === 'SUPERMODEL') {
            dispatch(fetchAllCredentials(email));
        }
    }, [dispatch, email, user, connection]);

    const handleProceed = () => {
        return new Promise((resolve) => {
            setResolvePromise(() => resolve);
            setIsFileSizeModal(true);
            setIsFileTypeModal(true);
            setCurrentStep(1);
        });
    };

    const handleFileSizeConfirm = () => {
        setIsFileSizeModal(false);
        setCurrentStep(2);
    };

    const handleFileTypeConfirm = () => {
        setIsFileTypeModal(false);
        if (currentStep === 2 && resolvePromise) {
            resolvePromise();
        }
    };

    const handleCancel = () => {
        setIsFileSizeModal(false);
        setIsFileTypeModal(false);
        setCurrentStep(0);
    };

    // Fetch available connections
    useEffect(() => {
        const fetchAvailableConnections = async () => {
            if (!email) return;
            
            console.log('Fetching available connections for email:', email);
            const connections = ['AWS', 'GCP', 'AZURE', 'ONEDRIVE', 'GOOGLEDRIVE', 'SHAREPOINT'];

            for (const conn of connections) {
                try {
                    console.log('Checking connection:', conn);
                    const result = await dispatch(fetchCredentials({ email, dataSource: conn })).unwrap();
                    console.log('Connection', conn, 'is available:', result);
                    
                    setAvailableConnections(prev => {
                        const updated = prev.includes(conn) ? prev : [...prev, conn];
                        console.log('Updated available connections:', updated);
                        return updated;
                    });
                } catch (err) {
                    console.log('Connection', conn, 'not available:', err);
                    // not available, skip
                }
            }
            setCredentialsFetched(true);
            console.log('Finished checking all connections');
        };

        if (user && email && !credentialsFetched && connection !== 'SUPERMODEL') {
            fetchAvailableConnections();
        }
    }, [user, email, credentialsFetched, dispatch, connection]);

    // Fetch buckets based on connection type
    useEffect(() => {
        const currentCredentials = connection === 'SHAREPOINT' ? (sharepointCredentials || credentials) : credentials;
        
        console.log('Bucket fetch useEffect triggered:', { 
            connection, 
            hasCredentials: !!currentCredentials,
            credentialKeys: currentCredentials ? Object.keys(currentCredentials) : []
        });

        if (connection === 'AWS' && currentCredentials?.accessKey && currentCredentials?.secretKey) {
            dispatch(fetchBuckets({
                accesskeyId: currentCredentials.accessKey,
                secretAccessKey: currentCredentials.secretKey,
                dataSource: connection
            }));
        } else if (connection === 'AZURE' && currentCredentials?.accountName && currentCredentials?.accountKey) {
            dispatch(fetchBuckets({
                accountName: currentCredentials.accountName,
                accountKey: currentCredentials.accountKey,
                dataSource: connection
            }));
        } else if (connection === 'GCP' && currentCredentials?.keyfile) {
            dispatch(fetchBuckets({
                keyfile: currentCredentials.keyfile,
                dataSource: connection
            }));
        } else if (connection === 'SHAREPOINT' && currentCredentials?.accessToken) {
            console.log('Fetching SharePoint sites with credentials:', {
                hasAccessToken: !!currentCredentials.accessToken,
                hasRefreshToken: !!currentCredentials.refreshToken,
                hasUserEmail: !!currentCredentials.userEmail
            });
            
            dispatch(fetchBuckets({
                accessToken: currentCredentials.accessToken,
                refreshToken: currentCredentials.refreshToken,
                userEmail: currentCredentials.userEmail,
                dataSource: connection
            }));
        } else {
            console.log('Resetting buckets for connection:', connection);
            dispatch(resetBuckets());
        }
    }, [credentials, sharepointCredentials, connection, dispatch]);

    const isFormValid = () => {
        const modelNameValidation = validateModelName(modelName);
        if (!modelNameValidation.isValid) return false;
        
        if (connection === 'SUPERMODEL') {
            return modelName && AllCredentials;
        }
        if (connection === 'LOCAL') {
            return modelName && path;
        }
        if (['AWS', 'AZURE', 'GCP'].includes(connection)) {
            return modelName && bucket;
        }
        if (connection === 'DROPBOX') {
            return modelName && accessToken && folderPath;
        }
        if (connection === 'ONEDRIVE') {
            return modelName && containerName;
        }
        if (connection === 'GOOGLEDRIVE') {
            return modelName && folderName;
        }
        if (connection === 'SHAREPOINT') {
            // For "ALL_DATA", don't require folder selection
            if (bucket === 'ALL_DATA') {
                return modelName && bucket;
            }
            // For specific sites, require both site and folder
            return modelName && bucket && selectedFolder;
        }
        return false;
    };

    // SharePoint folder fetching
    useEffect(() => {
        const currentCredentials = connection === 'SHAREPOINT' ? (sharepointCredentials || credentials) : credentials;
        
        console.log('SharePoint folder fetch useEffect:', { 
            connection, 
            bucket, 
            hasAccessToken: !!currentCredentials?.accessToken,
            hasUserEmail: !!currentCredentials?.userEmail,
            credentialsSource: sharepointCredentials ? 'local' : 'redux'
        });

        const timeoutId = setTimeout(() => {
            if (connection === 'SHAREPOINT' && 
                bucket && 
                bucket !== 'ALL_DATA' && 
                currentCredentials?.accessToken && 
                currentCredentials?.userEmail) {
                
                console.log('All conditions met, fetching SharePoint folders...');
                setFolderLoading(true);
                setFolders([]);
                setSelectedFolder('');

                const payload = {
                    siteId: bucket,
                    accessToken: currentCredentials.accessToken,
                    refreshToken: currentCredentials.refreshToken,
                    userEmail: currentCredentials.userEmail,
                };

                console.log('Dispatching fetchSharePointFolders with payload:', payload);

                dispatch(fetchSharePointFolders(payload))
                    .unwrap()
                    .then((response) => {
                        console.log('SharePoint folders response:', response);
                        const foldersData = response?.folders || response?.data?.folders || response || [];
                        setFolders(Array.isArray(foldersData) ? foldersData : []);
                    })
                    .catch((error) => {
                        console.error('Error fetching SharePoint folders:', error);
                        setFolders([]);
                        setError({ error: true, text: 'Failed to fetch SharePoint folders. Please check your credentials.' });
                    })
                    .finally(() => {
                        setFolderLoading(false);
                    });
            } else {
                console.log('Conditions not met for fetching SharePoint folders:', {
                    isSharePoint: connection === 'SHAREPOINT',
                    hasBucket: !!bucket,
                    isNotAllData: bucket !== 'ALL_DATA',
                    hasAccessToken: !!currentCredentials?.accessToken,
                    hasUserEmail: !!currentCredentials?.userEmail
                });
                setFolders([]);
                setSelectedFolder('');
                setFolderLoading(false);
            }
        }, 500);

        return () => clearTimeout(timeoutId);
    }, [connection, bucket, credentials, sharepointCredentials, dispatch]);

    // Handle adding a model
    const handleAddModel = async () => {
        if (!email) {
            setError({ error: true, text: 'Email is required to create a model.' });
            return;
        }
        if (isLoading || !isFormValid()) return;

        if (connection !== 'SUPERMODEL') {
            await handleProceed();
        }

        setIsLoading(true);

        let modelData = {
            email: user.email,
            modelName: modelName,
            dataSource: connection,
        };

        if (connection === 'SUPERMODEL') {
            modelData = {
                email: user.email,
                modelName: modelName,
                dataSource: 'SUPERMODEL',
                credentials: AllCredentials
            };
        }
        else if (connection === 'LOCAL') {
            modelData = {
                ...modelData,
                allFilesUploaded: false,
                triggered: false,
            };
        }
        else if (connection === 'AWS') {
            modelData = {
                ...modelData,
                accessKeyId: credentials?.accessKey,
                secretAccessKey: credentials?.secretKey,
                bucketName: bucket === "ALL_DATA" ? "All Data" : bucket,
            };
        } else if (connection === 'AZURE') {
            modelData = {
                ...modelData,
                accountName: credentials?.accountName,
                accountKey: credentials?.accountKey,
                containerName: bucket === "ALL_DATA" ? "All Data" : bucket,
            };
        } else if (connection === 'GCP') {
            modelData = {
                ...modelData,
                keyfile: credentials?.keyfile,
                bucketName: bucket === "ALL_DATA" ? "All Data" : bucket,
            };
        }
        else if (connection === 'ONEDRIVE') {
            modelData = {
                ...modelData,
                accessToken: credentials?.accessToken,
                refreshToken: credentials?.refreshToken,
                containerName: containerName,
            };
        }
        else if (connection === 'GOOGLEDRIVE') {
            modelData = {
                ...modelData,
                accessToken: credentials?.accessToken,
                refreshToken: credentials?.refreshToken,
                containerName: folderName,
            };
        } else if (connection === 'DROPBOX') {
            modelData = {
                ...modelData,
                accessToken: accessToken,
                folderPath: folderPath,
            };
        }
        else if (connection === 'SHAREPOINT') {
            const currentCredentials = sharepointCredentials || credentials;
            modelData = {
                ...modelData,
                accessToken: currentCredentials?.accessToken,
                refreshToken: currentCredentials?.refreshToken,
                userEmail: currentCredentials?.userEmail,
                siteId: bucket,
                folderId: selectedFolder,
                allFilesUploaded: false,
                triggered: false,
            };
        }

        try {
            const data = await createNewModel("user/modelDataUpload", modelData);

            // Upload files if the connection is LOCAL
            if (connection === 'LOCAL' && dirHandle) {
                await uploadFilesFromDirectory(dirHandle, data.modelId);
            }

            setIsLoading(false);
            navigate('/Models');
        } catch (error) {
            setError({ error: true, text: "There was an error creating the model." });
            setIsLoading(false);
        } finally {
            setIsLoading(false);
        }
    };

    const uploadFilesFromDirectory = async (dirHandle, modelId) => {
        for await (const entry of dirHandle.values()) {
            if (entry.kind === 'file') {
                const file = await entry.getFile();
                await uploadFileToBackend(file, modelId);
            } else if (entry.kind === 'directory') {
                await uploadFilesFromDirectory(entry, modelId);
            }
        }
        try {
            await performPostRequest('user/updateModelFileStatus', { modelId, allFilesUploaded: true })
            console.log("All files uploaded successfully");
        } catch (error) {
            console.log("Error updating file upload status:", error);
        }
    }

    const uploadFileToBackend = async (file, modelId) => {
        const sendData = new FormData();
        sendData.append("modelId", modelId);
        const fileExtension = file.name.split(".").pop();

        if (["doc", "docx", "jpg", "png", "txt", "pdf", "csv", "xlsx", "ppt", "pptx"].includes(fileExtension)) {
            try {
                sendData.append('file', file);
                await uploadSingFile("user/modelFileUpload", sendData);
            } catch (error) {
                console.log("Error uploading file:", error);
            }
        } else {
            console.log(`Unsupported file type: ${fileExtension}`);
        }
    }

    const handlePathSelection = async () => {
        try {
            const dirHandle = await window.showDirectoryPicker();
            setDirHandle(dirHandle);
            setPath(`/${dirHandle.name}`);
        } catch (error) {
            console.error("Failed to select directory:", error);
        }
    };

    const handleConnectionChange = (e) => {
        const newConnection = e.target.value;
        console.log('Connection changed to:', newConnection);
        
        setConnection(newConnection);
        setBucket('');
        setFolders([]);
        setSelectedFolder('');
        
        if (newConnection !== 'LOCAL') {
            setDirHandle(null);
            setPath('Enter path of local folder');
        }
        
        // Clear any previous errors
        setError({ error: false, text: '' });
    };

    return (
        <div className='flex'>
            <div className='flex flex-col items-start min-h-screen w-full py-[50px] mx-4 lg:mx-[42px]'>
                <h2 className='text-xl lg:text-[34px] lg:leading-[46px] text-[#0068E5] font-semibold mt-10 lg:mt-0'>Models</h2>
                <div className='flex items-center gap-2 my-4 lg:my-8'>
                    <Link to="/Models"><img className='w-4 lg:w-auto' src={LeftArrow} alt="" /></Link>
                    <h2 className='text-sm lg:text-[22px] lg:leading-[30px] text-[#020F20] font-semibold'>Create New Models</h2>
                </div>

                <div className='flex flex-col gap-5 w-full'>
                    <label className='flex flex-col'>
                        <span className='block text-[16px] leading-[21px] font-medium text-[#0068E5]'>Model Name</span>
                        <input 
                            type='text' 
                            placeholder='Enter Model Name' 
                            required 
                            value={modelName} 
                            onChange={(e) => { 
                                const newName = e.target.value; 
                                const validation = validateModelName(newName); 
                                setModelNameError(validation.message); 
                                setModelName(newName); 
                            }} 
                            className={`block px-3 py-[10px] mt-[10px] border ${modelNameError ? 'border-red-500' : 'border-[#0068E5]'} rounded-xl bg-transparent focus:outline-none max-w-[467px] w-full`} 
                        />
                    </label>

                    <label className='flex flex-col'>
                        <span className='block text-[16px] leading-[21px] font-medium text-[#0068E5]'>Connection</span>
                        <select 
                            value={connection} 
                            onChange={handleConnectionChange} 
                            className='block px-3 py-[10px] mt-[10px] border border-[#0068E5] rounded-xl bg-transparent focus:outline-none max-w-[467px] w-full'
                        >
                            <option value=''>Select</option>
                            {availableConnections.length > 0 ? (
                                availableConnections.map((conn) => (
                                    <option key={conn} value={conn}>
                                        {conn === 'SUPERMODEL' ? 'All Storages' : conn}
                                    </option>
                                ))
                            ) : (
                                <option disabled>No available connections</option>
                            )}
                        </select>
                    </label>

                    {connection === 'LOCAL' && (
                        <div className="">
                            <label htmlFor="localFolder" className="block text-[16px] leading-[21px] font-medium text-[#0068E5]">Add Local Folder</label>
                            <div className="flex items-center gap-4 relative max-w-[467px] w-full">
                                <input 
                                    type="text" 
                                    id="localFolder" 
                                    placeholder='Enter path of local folder' 
                                    readOnly 
                                    value={path} 
                                    className="block px-3 py-[10px] mt-[10px] border border-[#0068E5] rounded-xl bg-transparent focus:outline-none max-w-[467px] w-full" 
                                />
                                <img 
                                    className='absolute top-6 right-4 cursor-pointer' 
                                    src={Floder} 
                                    alt="" 
                                    onClick={handlePathSelection} 
                                />
                            </div>
                        </div>
                    )}

                    {connection === 'DROPBOX' && (
                        <div className='flex flex-col gap-5'>
                            <div>
                                <label htmlFor="accessToken" className="block text-[16px] leading-[21px] font-medium text-[#0068E5]">Access Token</label>
                                <input 
                                    type='text' 
                                    placeholder='Enter Dropbox Access Token' 
                                    value={accessToken} 
                                    onChange={(e) => setAccessToken(e.target.value)} 
                                    className='block px-3 py-[10px] mt-[10px] border border-[#0068E5] rounded-xl bg-transparent focus:outline-none max-w-[467px] w-full' 
                                />
                            </div>
                            <div>
                                <label htmlFor="folderpath" className="block text-[16px] leading-[21px] font-medium text-[#0068E5]">Folderpath</label>
                                <input 
                                    type='text' 
                                    placeholder='Enter Folder Path' 
                                    value={folderPath} 
                                    onChange={(e) => setFolderPath(e.target.value)} 
                                    className='block px-3 py-[10px] mt-[10px] border border-[#0068E5] rounded-xl bg-transparent focus:outline-none max-w-[467px] w-full' 
                                />
                            </div>
                        </div>
                    )}

                    {connection === 'ONEDRIVE' && (
                        <div className='flex flex-col gap-5'>
                            <div>
                                <label htmlFor="containername" className="block text-[16px] leading-[21px] font-medium text-[#0068E5]">Enter Container Name</label>
                                <input 
                                    type='text' 
                                    placeholder='Enter container name' 
                                    value={containerName} 
                                    onChange={(e) => setContainerName(e.target.value)} 
                                    className='block px-3 py-[10px] mt-[10px] border border-[#0068E5] rounded-xl bg-transparent focus:outline-none max-w-[467px] w-full' 
                                />
                            </div>
                        </div>
                    )}

                    {connection === 'GOOGLEDRIVE' && (
                        <div className='flex flex-col gap-5'>
                            <div>
                                <label htmlFor="foldername" className="block text-[16px] leading-[21px] font-medium text-[#0068E5]">Enter Folder Name</label>
                                <input 
                                    type='text' 
                                    placeholder='Enter folder name' 
                                    value={folderName} 
                                    onChange={(e) => setFolderName(e.target.value)} 
                                    className='block px-3 py-[10px] mt-[10px] border border-[#0068E5] rounded-xl bg-transparent focus:outline-none max-w-[467px] w-full' 
                                />
                            </div>
                        </div>
                    )}

                    {connection === 'SUPERMODEL' && (
                        <div className='max-w-[467px] w-full'>
                            <p className='text-md text-yellow-600 text-justify font-semibold'>
                                **Remember that All storages option may take a long time to create the model depending on the amount of data stored in different storage platforms
                            </p>
                        </div>
                    )}

                    {connection && connection !== 'LOCAL' && connection !== 'SUPERMODEL' && connection !== 'DROPBOX' && connection !== 'ONEDRIVE' && connection !== 'GOOGLEDRIVE' && (
                        <label className='flex flex-col'>
                            <span className='block text-[16px] leading-[21px] font-medium text-[#0068E5]'>
                                {connection === 'SHAREPOINT' ? 'Site' : 'Bucket'}
                            </span>
                            {buckets?.length > 0 ? (
                                <select
                                    name={connection === 'SHAREPOINT' ? 'sitename' : 'bucketname'}
                                    value={bucket}
                                    onChange={(e) => setBucket(e.target.value)}
                                    className="block px-3 py-[10px] mt-[10px] border border-[#0068E5] rounded-xl bg-transparent focus:outline-none max-w-[467px] w-full"
                                >
                                    <option value="" disabled>
                                        {connection === 'SHAREPOINT' ? 'Select a site' : 'Select a bucket'}
                                    </option>
                                    <option value="ALL_DATA">All Data</option>
                                    {buckets.map((item, index) => {
                                        let value, displayName;

                                        try {
                                            if (item && typeof item === 'object') {
                                                value = String(item.id || item.name || '');
                                                displayName = String(item.name || item.id || 'Unknown');
                                            } else {
                                                value = String(item || '');
                                                displayName = String(item || 'Unknown');
                                            }
                                        } catch (error) {
                                            console.error('Error processing bucket item:', item, error);
                                            value = `item-${index}`;
                                            displayName = `Item ${index}`;
                                        }

                                        return (
                                            <option key={index} value={value}>
                                                {displayName}
                                            </option>
                                        );
                                    })}
                                </select>
                            ) : (
                                <p>{bucketError ? "No buckets found. Check your credentials and permissions." : "Loading buckets..."}</p>
                            )}
                        </label>
                    )}

                    {connection === 'SHAREPOINT' && bucket && bucket !== 'ALL_DATA' && (
                        <label className='flex flex-col mt-4'>
                            <span className='block text-[16px] leading-[21px] font-medium text-[#0068E5]'>Select Folder</span>
                            {folderLoading ? (
                                <div className="flex items-center mt-2">
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500 mr-2"></div>
                                    <span className="text-blue-500">Loading folders...</span>
                                </div>
                            ) : folders.length > 0 ? (
                                <select 
                                    value={selectedFolder} 
                                    onChange={(e) => setSelectedFolder(e.target.value)} 
                                    className="block px-3 py-[10px] mt-[10px] border border-[#0068E5] rounded-xl bg-transparent focus:outline-none max-w-[467px] w-full"
                                >
                                    <option value="" disabled>Select a folder</option>
                                    {folders.map((folder, index) => (
                                        <option key={folder.id || index} value={folder.id || folder.name}>
                                            {folder.name || `Folder ${index + 1}`}
                                        </option>
                                    ))}
                                </select>
                            ) : (sharepointCredentials || credentials)?.accessToken ? (
                                <p className="text-gray-500 mt-2">No folders available for this site.</p>
                            ) : (
                                <p className="text-red-500 mt-2">SharePoint credentials not available. Please check your connection setup.</p>
                            )}
                        </label>
                    )}
                </div>

                {error.error && <p className="text-red-500">{error.text}</p>}
                {modelNameError && (<span className="text-red-500 text-sm mt-1">{modelNameError}</span>)}

                <Button 
                    className={`mt-7 lg:mt-[50px] ${!isFormValid() || isLoading || !email ? 'bg-gray-400 cursor-not-allowed' : ''}`} 
                    onClick={handleAddModel} 
                    disabled={!isFormValid() || isLoading || !email}
                >
                    {isLoading ? 'Creating...' : 'Create'}
                </Button>

                {!email && (
                    <p className="text-red-500 mt-2">Email is required to create a model.</p>
                )}
            </div>

            {/* File size modal */}
            {isFileSizeModal && (
                <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
                    <div className="bg-white rounded-lg p-6 lg:w-1/3 w-96">
                        <h2 className="text-2xl font-bold mb-4 text-center">⚠️ Important Notice</h2>
                        <p className="text-gray-700 mb-6 text-xl">
                            Please ensure that size of files are smaller than 100 MB before creating the model. Do you want to proceed?
                        </p>
                        <div className="flex justify-end space-x-4">
                            <button
                                onClick={handleCancel}
                                className="px-4 py-2 bg-gray-300 text-gray-800 rounded hover:bg-gray-400 text-xl"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleFileSizeConfirm}
                                className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 text-xl"
                            >
                                Proceed
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* File type modal */}
            {isFileTypeModal && currentStep === 2 && (
                <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
                    <div className="bg-white rounded-lg p-6 lg:w-1/3 w-96">
                        <h2 className="text-2xl font-bold mb-4 text-center">⚠️ Important Notice</h2>
                        <p className="text-gray-700 mb-6 text-xl">
                            Ensure that model training supports only the following file extensions: .txt, .docx, .pdf, .csv, .xlsx.
                        </p>
                        <div className="flex justify-end space-x-4">
                            <button
                                onClick={handleCancel}
                                className="px-4 py-2 bg-gray-300 text-gray-800 rounded hover:bg-gray-400 text-xl"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleFileTypeConfirm}
                                className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 text-xl"
                            >
                                Proceed
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Loader */}
            {isLoading && (
                <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-25 z-50">
                    <div className="loader border-t-4 border-blue-500 w-12 h-12 rounded-full animate-spin"></div>
                </div>
            )}
        </div>
    );
};

export default CreateModel;