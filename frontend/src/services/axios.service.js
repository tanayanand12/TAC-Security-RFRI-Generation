import axios from 'axios'

/**
 * Create an Axios Client with defaults
 */
const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL
});

const axiosService = function (options) {
  
  const onSuccess = function (response) {
    console.log("Sending request to: ", import.meta.env.VITE_API_BASE_URL);
    console.debug('Request Successful!', response);
    return response.data;
  }
  
  const onError = function (error) {
    console.error('Request Failed:', error.config);

    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
      console.error('Headers:', error.response.headers);
      console.log("error:", error.response.data);
      if(error.response.data.error == "already"){
          return "already";
      }
      if (error.response.status == 401) {
      }
      if (error.response.status == 500) {
      }

    } else {
      console.error('Error Message:', error.message);
    }

    return Promise.reject(error.response || error.message);
  }

  return client(options)
    .then(onSuccess)
    .catch(onError);
}

export default axiosService;