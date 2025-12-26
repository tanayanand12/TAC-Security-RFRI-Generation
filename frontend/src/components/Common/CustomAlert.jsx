import React from 'react';

const CustomAlert = ({ isOpen, onClose, message, isSuccess }) => {
    if (!isOpen) return null;
    const alertType = isSuccess === 'failed' ? 'failed' : isSuccess ? true : false;
    const alertTextColors = {
        true: 'text-green-500',
        false: 'text-yellow-500',
        failed: 'text-red-500',
    };
    const alertTitles = {
        true: 'Success!',
        false: 'Training in Progress',
        failed: 'Training Failed',
    };

    return (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
            <div className="bg-white rounded-lg shadow-lg p-8 max-w-sm w-full">
                <h2 className={`text-2xl font-bold ${alertTextColors[alertType]} mb-4`}>
                    {alertTitles[alertType]}
                </h2>
                
                {/* Display the message with line breaks */}
                <p className="text-gray-700 text-xl">
                    {message.split('\n').map((line, index) => (
                        <span key={index}>
                            {line}
                            <br />
                        </span>
                    ))}
                </p>

                <div className="mt-4 flex justify-end">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CustomAlert;
