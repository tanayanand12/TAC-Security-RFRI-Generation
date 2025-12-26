import axios from 'axios'



export const streamService = async ({ url, method, data }) => {

  const response = await axios({
    method: method,
    url: `${import.meta.env.VITE_BASE_URL}${url}`,
    data: data,
    responseType: 'stream'
  });

  const reader = response.data.getReader();
  let result = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    result += new TextDecoder("utf-8").decode(value);
  }
  return result;
}