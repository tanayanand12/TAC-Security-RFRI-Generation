import React from 'react';
import styles from '../VideoGeneration.module.css';

const VideoConfig = ({ config, onChange, models = [], disabled = false }) => {
  // Ensure models is always an array with fallbacks
  const safeModels = Array.isArray(models) && models.length > 0 ? models : [
    { name: 'veo2', display_name: 'VEO 2', supports_audio: false, description: 'Stable model, no audio generation' },
    { name: 'veo3', display_name: 'VEO 3', supports_audio: true, description: 'Latest model with audio generation' },
    { name: 'veo3_fast', display_name: 'VEO 3 Fast', supports_audio: true, description: 'Fast generation with audio' }
  ];

  const handleConfigChange = (field, value) => {
    if (disabled) return;
    onChange({
      ...config,
      [field]: value
    });
  };

  const handleAudioChange = (value) => {
    if (disabled) return;
    // If VEO 2 is selected, disable audio
    if (config.model_type === 'veo2') {
      handleConfigChange('generate_audio', false);
    } else {
      handleConfigChange('generate_audio', value);
    }
  };

  const handleModelChange = (modelType) => {
    if (disabled) return;
    const newConfig = {
      ...config,
      model_type: modelType
    };
    
    // Disable audio for VEO 2
    if (modelType === 'veo2') {
      newConfig.generate_audio = false;
    }
    
    onChange(newConfig);
  };

  return (
    <div className={styles.configSection}>
      <h3 className={styles.configTitle}>Video Configuration</h3>
      
      <div className={styles.configGrid}>
        <div className={styles.formGroup}>
          <label className={styles.formLabel}>Model</label>
          <select
            className={styles.formSelect}
            value={config.model_type || 'veo3'}
            onChange={(e) => handleModelChange(e.target.value)}
            disabled={disabled}
          >
            {safeModels.map((model, index) => (
              <option key={model.name || `model-${index}`} value={model.name}>
                {model.display_name} {!model.supports_audio && '(No Audio)'}
              </option>
            ))}
          </select>
          <small style={{ color: '#666', fontSize: '0.8rem' }}>
            {safeModels.find(m => m.name === config.model_type)?.description || 'Select a model for video generation'}
          </small>
        </div>

        <div className={styles.formGroup}>
          <label className={styles.formLabel}>Duration (seconds)</label>
          <select
            className={styles.formSelect}
            value={config.duration_seconds || 8}
            onChange={(e) => handleConfigChange('duration_seconds', parseInt(e.target.value))}
            disabled={disabled}
          >
            <option value={5}>5 seconds</option>
            <option value={8}>8 seconds</option>
          </select>
        </div>

        <div className={styles.formGroup}>
          <label className={styles.formLabel}>Aspect Ratio</label>
          <select
            className={styles.formSelect}
            value={config.aspect_ratio || '16:9'}
            onChange={(e) => handleConfigChange('aspect_ratio', e.target.value)}
            disabled={disabled}
          >
            <option value="16:9">16:9 (Landscape)</option>
            <option value="9:16">9:16 (Portrait)</option>
            <option value="1:1">1:1 (Square)</option>
          </select>
        </div>

        <div className={styles.formGroup}>
          <label className={styles.formLabel}>Quality Mode</label>
          <select
            className={styles.formSelect}
            value={config.use_fast ? 'fast' : 'quality'}
            onChange={(e) => handleConfigChange('use_fast', e.target.value === 'fast')}
            disabled={disabled}
          >
            <option value="quality">High Quality</option>
            <option value="fast">Fast Generation</option>
          </select>
        </div>

        <div className={styles.formGroup}>
          <label className={styles.formLabel}>Audio Generation</label>
          <select
            className={styles.formSelect}
            value={config.generate_audio ? 'enabled' : 'disabled'}
            onChange={(e) => handleAudioChange(e.target.value === 'enabled')}
            disabled={disabled || config.model_type === 'veo2'}
          >
            <option value="enabled">Enabled</option>
            <option value="disabled">Disabled</option>
          </select>
          {config.model_type === 'veo2' && (
            <small style={{ color: '#dc3545', fontSize: '0.8rem' }}>
              Audio generation is not supported with VEO 2
            </small>
          )}
        </div>

        <div className={styles.formGroup}>
          <label className={styles.formLabel}>Person Generation</label>
          <select
            className={styles.formSelect}
            value={config.person_generation || 'allow_adult'}
            onChange={(e) => handleConfigChange('person_generation', e.target.value)}
            disabled={disabled}
          >
            <option value="allow_adult">Allow Adult</option>
            <option value="allow_child">Allow Child</option>
            <option value="no_person">No Person</option>
          </select>
        </div>
      </div>

      <div className={styles.formGroup} style={{ marginTop: '1rem' }}>
        <label className={styles.formLabel}>
          <input
            type="checkbox"
            checked={config.enhance_prompt !== false}
            onChange={(e) => handleConfigChange('enhance_prompt', e.target.checked)}
            disabled={disabled}
            style={{ marginRight: '0.5rem' }}
          />
          Enhance Prompt with AI
        </label>
        <small style={{ color: '#666', fontSize: '0.8rem', display: 'block', marginTop: '0.25rem' }}>
          Use AI to improve and optimize your prompts for better video generation
        </small>
      </div>

      <div className={styles.formGroup}>
        <label className={styles.formLabel}>
          <input
            type="checkbox"
            checked={config.upload_to_gcs !== false}
            onChange={(e) => handleConfigChange('upload_to_gcs', e.target.checked)}
            disabled={disabled}
            style={{ marginRight: '0.5rem' }}
          />
          Upload to Google Cloud Storage
        </label>
        <small style={{ color: '#666', fontSize: '0.8rem', display: 'block', marginTop: '0.25rem' }}>
          Store generated videos in the cloud for easy access and sharing
        </small>
      </div>
    </div>
  );
};

export default VideoConfig;
