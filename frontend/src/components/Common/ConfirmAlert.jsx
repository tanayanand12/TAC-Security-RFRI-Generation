import React from 'react';

const ConfirmAlert = ({ message, onConfirm, onClose, onCancel, isOpen }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50" onClick={onClose} >
            <div className="bg-white rounded-lg shadow-lg p-8 max-w-sm w-full" onClick={(e) => e.stopPropagation()} >
                <p className='text-gray-700 text-2xl mb-4'>{message}</p>
                <div className='flex gap-4 justify-end'>
                    <button onClick={onConfirm} className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600">Delete</button>
                    <button onClick={onCancel || onClose} className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600">Cancel</button>
                </div>
            </div>
        </div>
    );
};

export default ConfirmAlert;
