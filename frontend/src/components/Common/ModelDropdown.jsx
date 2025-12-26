import React, { useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { fetchModelsByEmail } from '../../Store/slices/modelsSlice';

const ModelDropdown = ({ selectedModelID, onChange, disabled = false, className = "" }) => {
  const userModels = useSelector(state => state.models.userModels);
  const user = useSelector(state => state.auth.user);
  const dispatch = useDispatch();
  // Fetch models on mount if logged in
  useEffect(() => {
    if(user && user.email) {
      dispatch(fetchModelsByEmail(user.email));
    }
  }, [dispatch, user]);

  return (
    <select
      className={className}
      value={selectedModelID || ""}
      disabled={disabled || !userModels.length}
      onChange={e => onChange(e.target.value)}
    >
      <option value="">Select Model</option>
      {userModels.map(model => (
        <option key={model.dataset} value={model.dataset}>
          {model.modelName}
        </option>
      ))}
    </select>
  );
};

export default ModelDropdown;
