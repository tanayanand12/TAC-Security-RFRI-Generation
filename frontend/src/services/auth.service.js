import axiosService from "./axios.service";


export const uploadHeader = () => {
  return { 'Content-Type': 'multipart/form-data' }
}


export const saveUserData = async ({ name, email, accessToken }) => {

  const authHeader = { 'x-access-token': accessToken };
  console.log("authHeader:", authHeader);
  const options = {
    method: 'POST',
    url: '/user', // replace with your endpoint
    data: {
      name,
      email,
      licenseCode: 'FREE',
      usedSizeMB: 0,
      allowedSizeMB: 1024,
      stripeCustomerId: null
    },
    headers: authHeader
  };

  try {
    const response = await axiosService(options);
    console.log("result:", response);
    return response;
  } catch (error) {
    console.error('Error registering user:', error);
    throw error;
  }
};