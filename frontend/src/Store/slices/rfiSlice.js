import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { performGetRequest, performPostRequest } from '../../services/sendRequet.service';
import { uploadRfp, calculateRelevanceScore, getInterpreterStatus, getRequirementsMap } from '../../services/rfpApi.service';

// Thunks
export const fetchRfiList = createAsyncThunk(
	'rfi/fetchList',
	async (_, { rejectWithValue }) => {
		try {
			const resp = await performGetRequest('api/v1/agents/interpreter/jobs');
			if (Array.isArray(resp)) return resp; // new API returns an array of jobs
			if (resp && Array.isArray(resp.files)) return resp.files; // legacy shape
			return [];
		} catch (err) {
			return rejectWithValue(err.message || 'Failed to fetch RFI list');
		}
	}
);

/**
 * Upload RFP file only (separate from processing)
 */
export const uploadRfpFile = createAsyncThunk(
	'rfi/uploadRfp',
	async (payload, { rejectWithValue }) => {
		try {
			const { file, fileName } = payload;
			
			if (!file) {
				throw new Error('No file provided');
			}
			
			// Upload RFP file
			const response = await uploadRfp(file);
			console.log('RFP upload response:', response);
			
			// Get the job_id from response
			const jobId = response.job_id || response.id;
			
			// Return response with job_id
			return {
				jobId,
				fileName: response.file_name || fileName,
				status: response.status || 'uploaded',
				uploadedAt: response.uploaded_at || new Date().toISOString(),
				...response
			};
		} catch (err) {
			console.error('RFP upload error:', err);
			return rejectWithValue(err.response?.data || err.message || 'Upload failed');
		}
	}
);

/**
 * Calculate relevance score for a job
 */
export const calculateJobRelevanceScore = createAsyncThunk(
	'rfi/calculateRelevanceScore',
	async (jobId, { rejectWithValue }) => {
		try {
			const response = await calculateRelevanceScore(jobId);
			console.log('Relevance score response:', response);
			return { jobId, score: response };
		} catch (err) {
			console.error('Relevance score error:', err);
			return rejectWithValue(err.response?.data || err.message || 'Score calculation failed');
		}
	}
);

/**
 * Poll interpreter status
 */
export const pollInterpreterStatus = createAsyncThunk(
	'rfi/pollInterpreterStatus',
	async (jobId, { rejectWithValue }) => {
		try {
			const response = await getInterpreterStatus(jobId);
			return response;
		} catch (err) {
			return rejectWithValue(err.response?.data || err.message || 'Failed to get status');
		}
	}
);

/**
 * Fetch requirements map when processing is complete
 */
export const fetchRequirementsMap = createAsyncThunk(
	'rfi/fetchRequirementsMap',
	async (jobId, { rejectWithValue }) => {
		try {
			const response = await getRequirementsMap(jobId);
			return response;
		} catch (err) {
			console.warn('Failed to fetch requirements map, will use interpreter output:', err);
			// Don't reject, just return empty structure
			return {
				what_needs_to_be_filled: [],
				what_needs_to_be_created: [],
				what_needs_to_be_uploaded: [],
				risks_red_flags_exclusions: [],
				response_strategy_recommendations: []
			};
		}
	}
);

const rfiSlice = createSlice({
	name: 'rfi',
	initialState: {
		items: [],
		loading: false,
		error: null,
		processingId: null,
		jobId: null, // Store job_id after upload
		status: null, // Current processing status
		interpreterOutput: null, // Interpreter output when complete
		requirementsMap: null, // Requirements map data for frontend
		response: null, // Legacy field for backward compatibility
	},
	reducers: {
		clearResponse: (state) => {
			state.response = null;
			state.interpreterOutput = null;
			state.requirementsMap = null;
			state.status = null;
		},
		clearJobId: (state) => {
			state.jobId = null;
			state.status = null;
		}
		,
		setJobId: (state, action) => {
			state.jobId = action.payload || null;
			state.status = null;
			state.interpreterOutput = null;
			state.requirementsMap = null;
		}
	},
	extraReducers: (builder) => {
		builder
			.addCase(fetchRfiList.pending, (state) => {
				state.loading = true;
				state.error = null;
			})
			.addCase(fetchRfiList.fulfilled, (state, action) => {
				state.loading = false;
				state.items = action.payload || [];
			})
			.addCase(fetchRfiList.rejected, (state, action) => {
				state.loading = false;
				state.error = action.payload || action.error?.message || 'Failed to load RFI list';
			})
			.addCase(calculateJobRelevanceScore.pending, (state, action) => {
				state.loading = true;
				state.error = null;
			})
			.addCase(calculateJobRelevanceScore.fulfilled, (state, action) => {
				state.loading = false;
				// Update the job in items with score if needed
				const { jobId, score } = action.payload;
				const jobIndex = state.items.findIndex(item => item.id === jobId);
				if (jobIndex !== -1) {
					state.items[jobIndex].relevanceScore = score;
				}
			})
			.addCase(calculateJobRelevanceScore.rejected, (state, action) => {
				state.loading = false;
				state.error = action.payload || action.error?.message || 'Failed to calculate relevance score';
			})
			.addCase(pollInterpreterStatus.fulfilled, (state, action) => {
				state.status = action.payload.status || state.status;
				state.interpreterOutput = action.payload.interpreter_output || action.payload.interpreterOutput || null;
				
				// If processing is complete, update response
				if (action.payload.status === 'completed' || action.payload.status === 'complete' || action.payload.interpreter_output) {
					state.response = {
						...action.payload,
						fileName: action.payload.file_name || state.response?.fileName
					};
				}
			})
			.addCase(pollInterpreterStatus.rejected, (state, action) => {
				// Don't set error on polling rejection to avoid disrupting UI
				console.error('Polling error:', action.payload);
			})
			.addCase(fetchRequirementsMap.fulfilled, (state, action) => {
				state.requirementsMap = action.payload;
			});
	}
});

export const { clearResponse, clearJobId, setJobId } = rfiSlice.actions;
export default rfiSlice.reducer;
