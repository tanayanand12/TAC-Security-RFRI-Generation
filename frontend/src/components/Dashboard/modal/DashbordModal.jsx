import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../../Common/Dialog";
import OverviewTab from "./tabs/OverviewTab";
import EligibilityTab from "./tabs/EligibilityTab";
import GenerateTab from "./tabs/GenerateTab";
import useDashboardModal from "./hooks/useDashboardModal";
import { X, FileText, CheckCircle, Sparkles } from "lucide-react";

const tabs = [
  { id: "Overview", label: "Overview", icon: FileText },
  { id: "Eligibility", label: "Eligibility", icon: CheckCircle },
  { id: "Generate", label: "Generate", icon: Sparkles }
];

const DetailModal = ({ isOpen, onClose, title = "Project Name", jobId = null }) => {
    const { activeTab, setActiveTab, loading, error, data, eligibilityLoading, handleClose } = useDashboardModal({ isOpen, jobId, onClose });

    const renderTabContent = () => {
        switch (activeTab) {
            case "Overview":
                return <OverviewTab loading={loading} error={error} data={data} />;

            case "Eligibility":
                return <EligibilityTab loading={eligibilityLoading || loading || !data} data={data} />;

            // Upload functionality is now integrated into Eligibility tab

            case "Generate":
                return <GenerateTab loading={loading} data={data} jobId={jobId} />;

            default:
                return null;
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={handleClose} overlayClosable={false}>
            <DialogContent className="max-w-[85vw] max-h-[90vh] p-0 overflow-hidden flex flex-col bg-gradient-to-br from-slate-50 to-white border-0 shadow-2xl">
                {/* Header */}
                <div className="relative bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-6 pb-8">
                    <div className="flex items-center justify-between">
                        <div className="flex-1">
                            <DialogTitle className="text-2xl font-bold mb-2 text-white">{title}</DialogTitle>
                            <p className="text-blue-100 text-sm">Manage your project requirements and documents</p>
                        </div>
                        <button
                            type="button"
                            aria-label="Close"
                            onClick={(e) => {
                                e.stopPropagation();
                                handleClose();
                            }}
                            className="ml-4 rounded-lg p-2 text-white/80 hover:text-white hover:bg-white/20 transition-all duration-200 backdrop-blur-sm"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Enhanced Tabs */}
                <div className="px-6 -mt-4 relative z-10">
                    <div className="bg-white/80 backdrop-blur-md rounded-xl shadow-lg border border-white/20">
                        <div className="grid grid-cols-3 gap-1">
                            {tabs.map((tab) => {
                                const isActive = activeTab === tab.id;
                                const Icon = tab.icon;
                                return (
                                    <button
                                        key={tab.id}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setActiveTab(tab.id);
                                        }}
                                        className={`
                                            relative px-4 py-3 text-sm font-medium rounded-lg transition-all duration-200
                                            flex items-center justify-center gap-2 group
                                            ${isActive
                                                ? "bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-lg scale-105"
                                                : "text-gray-600 hover:text-gray-900 hover:bg-gray-100/50"
                                            }
                                        `}
                                    >
                                        <Icon className={`w-4 h-4 transition-transform duration-200 ${isActive ? "scale-110" : "group-hover:scale-110"}`} />
                                        <span className="hidden sm:inline">{tab.label}</span>
                                        {isActive && (
                                            <div className="absolute inset-0 rounded-lg bg-white/20 animate-pulse" />
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Tab Content */}
                <div className="flex-1 overflow-y-auto px-6 py-6">
                    <div className="animate-in fade-in-50 duration-300">
                        {renderTabContent()}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default DetailModal;
