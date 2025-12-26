// RfiRfpModule.jsx
import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  Search, 
  Filter, 
  Eye, 
  Edit, 
  FileText,
  Calendar,
  User,
  Building,
  TrendingUp,
  AlertCircle,
  Download,
  Sparkles
} from 'lucide-react';
import { rfiRfpService } from '../../../services/moduleServices';
import { rfiRfpActions } from '../../../Store/slices/rfiRfpSlice';
import RfiRfpViewModal from './RfpRfiViewModal';
import RfiRfpEditModal from './RfpRfiEditModal';
import styles from './RfiRfpModule.module.css';

const RfiRfpModule = () => {
  const dispatch = useDispatch();
  const { queueData, loading, error } = useSelector(state => state.rfiRfp || {
  queueData: [],
  loading: false,
  error: null
});

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('All Status');
  const [selectedPriority, setSelectedPriority] = useState('All Priority');
  const [selectedType, setSelectedType] = useState('All Types');

  // Modal states
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedRfi, setSelectedRfi] = useState(null);

  // Stats states
  const [stats, setStats] = useState({
    rfiDataSources: { value: '+3', label: 'this week' },
    urgentItems: { value: '2', label: 'urgent' },
    monthChange: { value: '-15%', label: 'vs last month' },
    quarterGrowth: { value: '+5%', label: 'vs last quarter' }
  });

  // Queue data state
  const [queueItems, setQueueItems] = useState([
    {
      id: 1,
      type: 'RFI',
      title: 'CISA Zero Trust Architecture Implementation',
      rfpNumber: 'RFI-2024-089',
      agency: 'Department of Defense',
      dueDate: 'Nov 15, 2024',
      owner: 'Sarah Chen',
      status: 'In Progress',
      progress: 65,
      issuer: 'CISA/DOD COMPLIANCE ASSESSMENT AND EXCELLENCE (CAE) NATIONAL ENVIRONMENTAL POLICY FOUNDATION',
      originalSource: 'https://sam.gov/opp/abc123def456',
      description: 'The Mission\'s Legal Advisor seeks to procure a Consultant to build a framework to address threats to national environmental policy foundation...'
    },
    {
      id: 2,
      type: 'RFP',
      title: 'Cloud Security Posture Management',
      rfpNumber: 'RFI-2024-091',
      agency: 'Department of Homeland Security',
      dueDate: 'Nov 20, 2024',
      owner: 'Michael Rodriguez',
      status: 'Draft',
      progress: 30,
      issuer: 'DHS Cybersecurity Division',
      originalSource: 'https://sam.gov/opp/xyz789ghi012',
      description: 'Seeking cloud security solutions for comprehensive threat management...'
    },
    {
      id: 3,
      type: 'RFI',
      title: 'Incident Response & Forensics Capabilities',
      rfpNumber: 'RFI-2024-093',
      agency: 'General Services Administration',
      dueDate: 'Nov 18, 2024',
      owner: 'Jennifer Park',
      status: 'Review',
      progress: 85,
      issuer: 'GSA IT Security Division',
      originalSource: 'https://sam.gov/opp/jkl345mno678',
      description: 'Request for information on incident response and digital forensics capabilities...'
    },
    {
      id: 4,
      type: 'RFP',
      title: 'Supply Chain Risk Management Solution',
      rfpNumber: 'RFI-2024-095',
      agency: 'Department of Energy',
      dueDate: 'Nov 25, 2024',
      owner: 'David Thompson',
      status: 'Draft',
      progress: 20,
      issuer: 'DOE Supply Chain Security Office',
      originalSource: 'https://sam.gov/opp/pqr901stu234',
      description: 'Comprehensive supply chain risk management and monitoring solution...'
    }
  ]);

  // Filter options states
  const [statusOptions] = useState([
    'All Status',
    'In Progress',
    'Draft',
    'Review',
    'Submitted',
    'Archived'
  ]);

  const [priorityOptions] = useState([
    'All Priority',
    'High',
    'Medium',
    'Low'
  ]);

  const [typeOptions] = useState([
    'All Types',
    'RFI',
    'RFP',
    'RFQ'
  ]);

  // Handle view click
  const handleView = async (item) => {
    try {
      dispatch(rfiRfpActions.fetchStart());
      
      // Fetch PDF and details from backend
      const response = await rfiRfpService.getRfiDetails({
        rfi_id: item.id,
        rfp_number: item.rfpNumber
      });
      
      setSelectedRfi({
        ...item,
        pdfUrl: response.data.pdf_url,
        details: response.data.details
      });
      
      setViewModalOpen(true);
      dispatch(rfiRfpActions.fetchSuccess(response));
    } catch (error) {
      console.error('Error fetching RFI details:', error);
      dispatch(rfiRfpActions.fetchFailure(error.message));
    }
  };

  // Handle edit click
  const handleEdit = (item) => {
    setSelectedRfi(item);
    setEditModalOpen(true);
  };

  // Handle generate draft from view modal
  const handleGenerateDraft = () => {
    setViewModalOpen(false);
    setEditModalOpen(true);
  };

  // Get status badge class
  const getStatusClass = (status) => {
    const statusMap = {
      'In Progress': styles.statusInProgress,
      'Draft': styles.statusDraft,
      'Review': styles.statusReview,
      'Submitted': styles.statusSubmitted,
      'Archived': styles.statusArchived
    };
    return statusMap[status] || styles.statusDraft;
  };

  // Get type badge class
  const getTypeClass = (type) => {
    const typeMap = {
      'RFI': styles.typeRfi,
      'RFP': styles.typeRfp,
      'RFQ': styles.typeRfq
    };
    return typeMap[type] || styles.typeRfi;
  };

  // Filter queue items
  const filteredItems = queueItems.filter(item => {
    const matchesSearch = searchQuery === '' || 
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.rfpNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.agency.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = selectedStatus === 'All Status' || item.status === selectedStatus;
    const matchesType = selectedType === 'All Types' || item.type === selectedType;
    
    return matchesSearch && matchesStatus && matchesType;
  });

  return (
    <div className={styles.container}>
      {/* Header Stats */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statContent}>
            <div className={styles.statLabel}>RFI Data Sources</div>
            <div className={styles.statValue}>{stats.rfiDataSources.value}</div>
            <div className={styles.statSubtext}>{stats.rfiDataSources.label}</div>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statContent}>
            <div className={styles.statLabel}>Urgent</div>
            <div className={`${styles.statValue} ${styles.statValueUrgent}`}>
              {stats.urgentItems.value}
            </div>
            <div className={styles.statSubtext}>{stats.urgentItems.label}</div>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statContent}>
            <div className={styles.statLabel}>Monthly Trend</div>
            <div className={`${styles.statValue} ${styles.statValueNegative}`}>
              {stats.monthChange.value}
            </div>
            <div className={styles.statSubtext}>{stats.monthChange.label}</div>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statContent}>
            <div className={styles.statLabel}>Quarterly Growth</div>
            <div className={`${styles.statValue} ${styles.statValuePositive}`}>
              {stats.quarterGrowth.value}
            </div>
            <div className={styles.statSubtext}>{stats.quarterGrowth.label}</div>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className={styles.filtersSection}>
        <div className={styles.searchBar}>
          <Search className={styles.searchIcon} size={20} />
          <input
            type="text"
            placeholder="Search RFIs by title, agency, or ID..."
            className={styles.searchInput}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className={styles.filterGroup}>
          <Filter className={styles.filterIcon} size={20} />
          
          <select
            className={styles.filterSelect}
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
          >
            {statusOptions.map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>

          <select
            className={styles.filterSelect}
            value={selectedPriority}
            onChange={(e) => setSelectedPriority(e.target.value)}
          >
            {priorityOptions.map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>

          <select
            className={styles.filterSelect}
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
          >
            {typeOptions.map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Queue Table */}
      <div className={styles.queueSection}>
        <div className={styles.queueHeader}>
          <h2 className={styles.queueTitle}>Active RFI/RFP Queue</h2>
          <div className={styles.queueCount}>{filteredItems.length} Items</div>
        </div>

        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead className={styles.tableHead}>
              <tr>
                <th className={styles.tableHeader}>TYPE</th>
                <th className={styles.tableHeader}>RFI/RFP DETAILS</th>
                <th className={styles.tableHeader}>AGENCY</th>
                <th className={styles.tableHeader}>DUE DATE</th>
                <th className={styles.tableHeader}>OWNER</th>
                <th className={styles.tableHeader}>STATUS</th>
                <th className={styles.tableHeader}>PROGRESS</th>
                <th className={styles.tableHeader}>ACTIONS</th>
              </tr>
            </thead>
            <tbody className={styles.tableBody}>
              {filteredItems.map((item) => (
                <tr key={item.id} className={styles.tableRow}>
                  <td className={styles.tableCell}>
                    <span className={`${styles.typeBadge} ${getTypeClass(item.type)}`}>
                      {item.type}
                    </span>
                  </td>
                  
                  <td className={styles.tableCell}>
                    <div className={styles.detailsCell}>
                      <div className={styles.itemTitle}>{item.title}</div>
                      <div className={styles.itemNumber}>{item.rfpNumber}</div>
                    </div>
                  </td>
                  
                  <td className={styles.tableCell}>
                    <div className={styles.agencyCell}>
                      <Building size={16} className={styles.cellIcon} />
                      <span>{item.agency}</span>
                    </div>
                  </td>
                  
                  <td className={styles.tableCell}>
                    <div className={styles.dateCell}>
                      <Calendar size={16} className={styles.cellIcon} />
                      <span>{item.dueDate}</span>
                    </div>
                  </td>
                  
                  <td className={styles.tableCell}>
                    <div className={styles.ownerCell}>
                      <User size={16} className={styles.cellIcon} />
                      <span>{item.owner}</span>
                    </div>
                  </td>
                  
                  <td className={styles.tableCell}>
                    <span className={`${styles.statusBadge} ${getStatusClass(item.status)}`}>
                      {item.status}
                    </span>
                  </td>
                  
                  <td className={styles.tableCell}>
                    <div className={styles.progressCell}>
                      <div className={styles.progressBar}>
                        <div 
                          className={styles.progressFill}
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                      <span className={styles.progressText}>{item.progress}%</span>
                    </div>
                  </td>
                  
                  <td className={styles.tableCell}>
                    <div className={styles.actionButtons}>
                      <button
                        className={styles.actionButton}
                        onClick={() => handleView(item)}
                        title="View"
                      >
                        <Eye size={18} />
                        <span>View</span>
                      </button>
                      <button
                        className={styles.actionButton}
                        onClick={() => handleEdit(item)}
                        title="Edit"
                      >
                        <Edit size={18} />
                        <span>Edit</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredItems.length === 0 && (
            <div className={styles.emptyState}>
              <FileText className={styles.emptyIcon} />
              <h3 className={styles.emptyTitle}>No RFIs/RFPs Found</h3>
              <p className={styles.emptyDescription}>
                Try adjusting your search or filter criteria
              </p>
            </div>
          )}
        </div>
      </div>

      {/* View Modal */}
      {viewModalOpen && selectedRfi && (
        <RfiRfpViewModal
          isOpen={viewModalOpen}
          onClose={() => setViewModalOpen(false)}
          rfiData={selectedRfi}
          onGenerateDraft={handleGenerateDraft}
        />
      )}

      {/* Edit/Draft Modal */}
      {editModalOpen && selectedRfi && (
        <RfiRfpEditModal
          isOpen={editModalOpen}
          onClose={() => setEditModalOpen(false)}
          rfiData={selectedRfi}
        />
      )}
    </div>
  );
};

export default RfiRfpModule;