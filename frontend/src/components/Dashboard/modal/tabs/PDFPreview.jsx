export default function PDFPreview({ loading, error, url, onBack }) {
  if (loading) {
    return (
      <div className="flex items-center justify-center h-full w-full">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Preparing PDF preview...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full w-full">
        <div className="text-center text-red-600 p-4">
          <p className="mb-2">{error}</p>
          <button
            onClick={onBack}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
          >
            Back to Edit
          </button>
        </div>
      </div>
    );
  }

  if (!url) {
    return <div className="flex items-center justify-center h-full w-full text-gray-500">No preview available</div>;
  }

  return (
    <iframe title="Proposal PDF Preview" src={url} className="w-full h-[calc(100vh-280px)]" />
  );
}
