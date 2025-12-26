//src/Utils/apiService.js
import { API_CONFIG, getDefaultHeaders, handleApiError } from './api.config.js';

const DEFAULT_HEADERS = {
	'Content-Type': 'application/json'
};

function buildUrl(baseUrl, path, query) {
	const url = new URL(path, baseUrl || window.location.origin);
	if (query && typeof query === 'object') {
		Object.entries(query).forEach(([key, value]) => {
			if (value === undefined || value === null) return;
			if (Array.isArray(value)) {
				value.forEach(v => url.searchParams.append(key, String(v)));
			} else {
				url.searchParams.set(key, String(value));
			}
		});
	}
	return url.toString();
}

async function request(method, { baseUrl, path = '/', query, body, headers = {}, signal, credentials, token } = {}) {
	const url = buildUrl(baseUrl || API_CONFIG.BASE_URL, path, query);
	
	// Merge default headers with provided headers and add auth token if provided
	const finalHeaders = { 
		...DEFAULT_HEADERS, 
		...getDefaultHeaders(token),
		...headers 
	};
	
	const options = {
		method: method.toUpperCase(),
		headers: finalHeaders,
		signal,
		credentials: credentials || 'include',
		mode: 'cors' // Explicitly set CORS mode
	};
	
	if (body !== undefined && body !== null) {
		if (body instanceof FormData) {
			// Don't set Content-Type for FormData, let browser set it
			delete options.headers['Content-Type'];
			options.body = body;
		} else {
			options.body = typeof body === 'string' ? body : JSON.stringify(body);
		}
	}
	
	try {
		const response = await fetch(url, options);
		const contentType = response.headers.get('content-type') || '';
		let data;
		
		if (contentType.includes('application/json')) {
			data = await response.json();
		} else if (contentType.startsWith('text/')) {
			data = await response.text();
		} else {
			data = await response.arrayBuffer();
		}
		
		if (!response.ok) {
			const err = new Error(`HTTP ${response.status} ${response.statusText}`);
			err.status = response.status;
			err.statusText = response.statusText;
			err.data = data;
			throw err;
		}
		
		return data;
	} catch (error) {
		// Handle network errors and API errors
		if (error.status) {
			// This is an API error (from our error handling above)
			const userMessage = handleApiError(error);
			const enhancedError = new Error(userMessage);
			enhancedError.status = error.status;
			enhancedError.statusText = error.statusText;
			enhancedError.data = error.data;
			throw enhancedError;
		} else {
			// This is a network error
			throw new Error('Network error. Please check your connection and try again.');
		}
	}
}

export function performGetRequest(options) {
	return request('GET', options);
}

export function performPostRequest(options) {
	return request('POST', options);
}

export function performPutRequest(options) {
	return request('PUT', options);
}

export function performPatchRequest(options) {
	return request('PATCH', options);
}

export function performDeleteRequest(options) {
	return request('DELETE', options);
}

// Simple RPC-style WebSocket client
export class WebSocketRPCClient {
	constructor(url, { protocols, reconnect = true, reconnectDelayMs = 1000 } = {}) {
		
		this.url = url || import.meta.env.VITE_WS_URL || 'ws://localhost:5001/ws';
		this.protocols = protocols;
		this.reconnect = reconnect;
		this.reconnectDelayMs = reconnectDelayMs;
		this.socket = null;
		this.pending = new Map();
		this.handlers = new Map(); // method -> function
		this.nextId = 1;
		this._connect();
	}

	_connect() {
		this.socket = new WebSocket(this.url, this.protocols);
		this.socket.onopen = () => {};
		this.socket.onclose = () => {
			if (this.reconnect) setTimeout(() => this._connect(), this.reconnectDelayMs);
		};
		this.socket.onerror = () => {};
		this.socket.onmessage = (evt) => {
			try {
				const msg = JSON.parse(evt.data);
				if (msg.id && this.pending.has(msg.id)) {
					const { resolve, reject } = this.pending.get(msg.id);
					this.pending.delete(msg.id);
					if (msg.error) reject(msg.error);
					else resolve(msg.result);
					return;
				}
				if (msg.method) {
					const handler = this.handlers.get(msg.method);
					if (handler) {
						Promise.resolve(handler(msg.params))
							.then((result) => {
								if (msg.id) this._send({ id: msg.id, result });
							})
							.catch((error) => {
								if (msg.id) this._send({ id: msg.id, error: String(error?.message || error) });
							});
					}
				}
			} catch (_) {}
		};
	}

	_send(payload) {
		if (this.socket && this.socket.readyState === WebSocket.OPEN) {
			this.socket.send(JSON.stringify(payload));
		}
	}

	// Client-initiated call
	call(method, params) {
		const id = this.nextId++;
		this._send({ id, method, params });
		return new Promise((resolve, reject) => {
			this.pending.set(id, { resolve, reject });
			setTimeout(() => {
				if (this.pending.has(id)) {
					this.pending.delete(id);
					reject(new Error('WebSocket RPC timeout'));
				}
			}, 30000);
		});
	}

	// Register a server-callable handler
	on(method, handler) {
		this.handlers.set(method, handler);
		return () => this.handlers.delete(method);
	}

	close() {
		this.reconnect = false;
		if (this.socket) this.socket.close();
	}
}