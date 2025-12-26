import axiosService from "./axios.service";
import { uploadHeader } from "./auth.service";
import { streamService } from "./stream.service";

export const getPromptInput = async (url, inputs) => {
  return await streamService({ url: `/${url}`, method: 'POST', data: inputs });
}

export const performPostRequest = async (url, sendData) => {
  // console.log("url:", url )
  return await axiosService({ url: `/${url}`, method: 'POST', data: sendData });
}

export const uploadSingFile = async (url, inputs) => {
  console.debug('url: ', url);
  console.debug('inputs: ', inputs);
  return await axiosService({ url: `/${url}`, method: 'POST', data: inputs, headers: uploadHeader() });
}
export const createNewModel = async(url, inputs) => {
  return await axiosService({ url: `/${url}`, method: 'POST', data: inputs });
}

export const getUserData = async (url, inputs) => {
  return await axiosService({ url: `/${url}`, method: 'GET', data: inputs });
}

export const performGetRequest = async (url, token) => {
  const normalized = typeof url === 'string' && url.startsWith('/') ? url : `/${url}`;
  return await axiosService({
    url: normalized,
    method: 'GET',
    headers: token ? { 'x-access-token': token } : {}
  });
}
