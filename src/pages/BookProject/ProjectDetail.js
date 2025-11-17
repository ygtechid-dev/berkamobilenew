import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  StyleSheet,
  TouchableOpacity,
  Alert,
  TextInput,
  Modal,
  ActivityIndicator,
  StatusBar,
  RefreshControl,
} from 'react-native';
import {
  Card,
  Button,
  Divider,
} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import axios from 'axios';
import { API_URL } from '../../context/APIUrl';
import InvestmentDialog from '../../component/Dialog/InvestmentDialog';

const ProjectDetail = ({ navigation, route }) => {
  const { projectData: initialProjectData, userData, userBalance } = route.params;

  // State management
  const [projectData, setProjectData] = useState(initialProjectData);
  const [investmentAmount, setInvestmentAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showInvestDialog, setShowInvestDialog] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [currentBalance, setCurrentBalance] = useState(userBalance);

  console.log('sets', showInvestDialog);
  

    const onProceedInvest = useCallback((amount: number) => {
    // kamu bisa simpan sementara amount di state lalu buka ConfirmationDialog
    // atau langsung panggil handleInvestment(amount)
    setShowInvestDialog(false);
    setShowConfirmDialog(true);
    setInvestmentAmount(String(amount));
  }, []);

  useEffect(() => {
    fetchProjectDetails();
    fetchCurrentBalance();
  }, []);

  // Fetch latest project details
  const fetchProjectDetails = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/project/${projectData.id}`);
      if (response.data.status === 'success') {
        setProjectData(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching project details:', error);
    }
  };

  // Fetch current user balance
  const fetchCurrentBalance = async () => {
    try {
      const response = await axios.get(
        `${API_URL}/api/balance/${userData.user_investor_id}/investor`
      );
      if (response.data.status === 'success') {
        setCurrentBalance(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching balance:', error);
    }
  };

  // Handle refresh
  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    await Promise.all([fetchProjectDetails(), fetchCurrentBalance()]);
    setRefreshing(false);
  }, []);

  // Format currency
  const formatToRupiah = useCallback((amount) => {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(numAmount)) return 'Rp 0';
    return `Rp ${numAmount.toLocaleString('id-ID')}`;
  }, []);

  // Calculate investment validation
  const validateInvestment = useCallback(() => {
    const amount = parseFloat(investmentAmount);
    
    if (isNaN(amount) || amount <= 0) {
      return { valid: false, message: 'Jumlah investasi harus lebih dari 0' };
    }

    if (projectData.minimum_investasi && amount < projectData.minimum_investasi) {
      return { 
        valid: false, 
        message: `Minimum investasi adalah ${formatToRupiah(projectData.minimum_investasi)}` 
      };
    }

    if (amount > currentBalance.available_balance) {
      return { 
        valid: false, 
        message: `Saldo tidak mencukupi. Saldo tersedia: ${formatToRupiah(currentBalance.available_balance)}` 
      };
    }

    if (amount > projectData.remaining_funding) {
      return { 
        valid: false, 
        message: `Melebihi dana yang dibutuhkan. Sisa kebutuhan: ${formatToRupiah(projectData.remaining_funding)}` 
      };
    }

    return { valid: true, message: '' };
  }, [investmentAmount, projectData, currentBalance, formatToRupiah]);

  // Handle investment submission
  const handleInvestment = async () => {
    setLoading(true);
    try {
      const investmentData = {
        investor_id: userData.id,
        user_investor_id: userData.user_investor_id,
        jumlah_investasi: parseFloat(investmentAmount),
        metode_transfer: 'BALANCE',
        notes: `Investment via app balance for project ${projectData.nama_barang}`
      };

      const response = await axios.post(
        `${API_URL}/api/project/${projectData.id}/invest`,
        investmentData
      );

      if (response.data.status === 'success') {
        // Update balance immediately after successful investment
        const investmentAmountNum = parseFloat(investmentAmount);
        const updatedBalance = {
          ...currentBalance,
          available_balance: currentBalance.available_balance - investmentAmountNum,
          held_balance: currentBalance.held_balance + investmentAmountNum,
          last_transaction_at: new Date().toISOString()
        };
        setCurrentBalance(updatedBalance);

        // Update project data if available in response
        if (response.data.data && response.data.data.new_total_funding) {
          const updatedProjectData = {
            ...projectData,
            total_funded: response.data.data.new_total_funding,
            remaining_funding: Math.max(0, projectData.target_funding - response.data.data.new_total_funding),
            investor_count: (projectData.investor_count || 0) + 1,
            is_fully_funded: response.data.data.project_fully_funded || false
          };
          setProjectData(updatedProjectData);
        }

        Alert.alert(
          'Investasi Berhasil!',
          `Anda telah berinvestasi ${formatToRupiah(investmentAmount)} pada proyek ${projectData.nama_barang}`,
          [
            {
              text: 'OK',
              onPress: () => {
                setShowConfirmDialog(false);
                setShowInvestDialog(false);
                setInvestmentAmount('');
                
                // Refresh data to get latest from server
                onRefresh();
                
                // Navigate to investment history or home
                navigation.navigate('PaymentHistory', {
                  userData: userData,
                  balanceUser: updatedBalance,
                  activeTab: 'investments'
                });
              }
            }
          ]
        );
      }
    } catch (error) {
      console.error('Investment error:', error.response);
      const errorMessage = error.response?.data?.error || 'Terjadi kesalahan saat melakukan investasi';
      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Memoize calculation info to prevent unnecessary re-renders
  const calculationInfo = useMemo(() => {
    if (!investmentAmount) return null;
    
    const amount = parseFloat(investmentAmount);
    if (isNaN(amount)) return null;

    return {
      investmentAmount: amount,
      remainingBalance: currentBalance.available_balance - amount,
      estimatedProfit: projectData.expected_profit_percentage 
        ? (amount * projectData.expected_profit_percentage) / 100 
        : 0,
      totalProfit: projectData.expected_profit_percentage && projectData.durasi_cicilan
        ? (amount * projectData.expected_profit_percentage * projectData.durasi_cicilan) / 100
        : 0
    };
  }, [investmentAmount, currentBalance.available_balance, projectData.expected_profit_percentage, projectData.durasi_cicilan]);

  // Separate component for amount input to prevent re-renders
  const AmountInputSection = React.memo(() => (
    <View>
      <Text style={styles.inputLabel}>Jumlah Investasi:</Text>
      <View style={styles.inputContainer}>
        <Text style={styles.currencyPrefix}>Rp</Text>
        <TextInput
          style={styles.amountInput}
          value={investmentAmount}
          onChangeText={setInvestmentAmount}
          placeholder="0"
          placeholderTextColor="#999"
          keyboardType="numeric"
          returnKeyType="done"
          autoFocus={false}
          blurOnSubmit={false}
        />
      </View>
    </View>
  ));



  // Confirmation Dialog Component
  const ConfirmationDialog = React.memo(() => (
    <Modal
      visible={showConfirmDialog}
      animationType="fade"
      transparent={true}
      onRequestClose={() => setShowConfirmDialog(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.confirmationModalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Konfirmasi Investasi</Text>
            <TouchableOpacity 
              onPress={() => setShowConfirmDialog(false)}
              style={styles.closeButton}
            >
              <Icon name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>
          
          <View style={styles.modalContent}>
            <Text style={styles.confirmationText}>
              Apakah Anda yakin ingin berinvestasi?
            </Text>
            
            <Card style={styles.confirmationCard}>
              <View style={styles.confirmationRow}>
                <Text style={styles.confirmationLabel}>Proyek:</Text>
                <Text style={styles.confirmationValue}>{projectData.nama_barang}</Text>
              </View>
              <View style={styles.confirmationRow}>
                <Text style={styles.confirmationLabel}>Jumlah:</Text>
                <Text style={styles.confirmationValue}>
                  {formatToRupiah(investmentAmount)}
                </Text>
              </View>
              <View style={styles.confirmationRow}>
                <Text style={styles.confirmationLabel}>Metode:</Text>
                <Text style={styles.confirmationValue}>Saldo Aplikasi</Text>
              </View>
              {projectData.expected_profit_percentage && (
                <>
                  <View style={styles.confirmationDivider} />
                  <View style={styles.confirmationRow}>
                    <Text style={styles.confirmationLabel}>Estimasi Profit/Bulan:</Text>
                    <Text style={[styles.confirmationValue, { color: '#4CAF50' }]}>
                      {formatToRupiah((parseFloat(investmentAmount) * projectData.expected_profit_percentage) / 100)}
                    </Text>
                  </View>
                  {projectData.durasi_cicilan && (
                    <View style={styles.confirmationRow}>
                      <Text style={styles.confirmationLabel}>Total Profit:</Text>
                      <Text style={[styles.confirmationValue, { color: '#4CAF50', fontWeight: 'bold' }]}>
                        {formatToRupiah((parseFloat(investmentAmount) * projectData.expected_profit_percentage * projectData.durasi_cicilan) / 100)}
                      </Text>
                    </View>
                  )}
                </>
              )}
            </Card>
          </View>
          
          <View style={styles.modalActions}>
            <Button 
              mode="outlined" 
              onPress={() => setShowConfirmDialog(false)}
              style={styles.cancelButton}
            >
              Batal
            </Button>
            <Button
              mode="contained"
              onPress={handleInvestment}
              loading={loading}
              disabled={loading}
              style={styles.confirmButton}
            >
              {loading ? 'Memproses...' : 'Konfirmasi'}
            </Button>
          </View>
              </View>
      </View>
    </Modal>
  ));

  // Calculate progress percentage
  const progressPercentage = projectData.target_funding > 0 
    ? Math.min((projectData.total_funded / projectData.target_funding) * 100, 100) 
    : 0;

  const isFullyFunded = projectData.total_funded >= projectData.target_funding;
  const canInvest = projectData.status === 'OPEN_FUNDING' && !isFullyFunded;

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#1EAAA6" barStyle="light-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Icon name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Detail Proyek</Text>
        <TouchableOpacity
          style={styles.refreshButton}
          onPress={onRefresh}
        >
          <Icon name="refresh" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Project Image */}
        <Image
          source={{ 
            uri: projectData.url_foto_project || 'https://via.placeholder.com/400x200'
          }}
          style={styles.projectImage}
          resizeMode="cover"
        />

        {/* Project Info Card */}
        <Card style={styles.projectInfoCard}>
          <View style={styles.projectHeader}>
            <View style={styles.projectTitleContainer}>
              <Text style={styles.projectTitle}>{projectData.nama_barang}</Text>
              <View style={styles.statusBadge}>
                <Text style={styles.statusText}>
                  {projectData.status === 'OPEN_FUNDING' ? 'Buka Funding' : 
                   projectData.status === 'FUNDED' ? 'Terdanai' : 
                   projectData.status}
                </Text>
              </View>
            </View>
            <Text style={styles.projectCode}>{projectData.kode_project}</Text>
          </View>

          {projectData.deskripsi && (
            <Text style={styles.projectDescription}>{projectData.deskripsi}</Text>
          )}

          <Divider style={styles.divider} />

          {/* Funding Progress */}
          <View style={styles.fundingSection}>
            <Text style={styles.sectionTitle}>Progress Funding</Text>
            
            <View style={styles.fundingAmounts}>
              <View style={styles.fundingItem}>
                <Text style={styles.fundingLabel}>Terkumpul</Text>
                <Text style={styles.fundingValue}>
                  {formatToRupiah(projectData.total_funded || 0)}
                </Text>
              </View>
              <View style={styles.fundingItem}>
                <Text style={styles.fundingLabel}>Target</Text>
                <Text style={styles.fundingValue}>
                  {formatToRupiah(projectData.target_funding || 0)}
                </Text>
              </View>
            </View>

            {/* Progress Bar */}
            <View style={styles.progressBarContainer}>
              <View style={styles.progressBarBackground}>
                <View 
                  style={[
                    styles.progressBarFill, 
                    { width: `${progressPercentage}%` }
                  ]} 
                />
              </View>
              <Text style={styles.progressText}>
                {progressPercentage.toFixed(1)}% terdanai
              </Text>
            </View>

            {!isFullyFunded && (
              <View style={styles.remainingFunding}>
                <Text style={styles.remainingLabel}>Sisa Kebutuhan:</Text>
                <Text style={styles.remainingValue}>
                  {formatToRupiah(projectData.remaining_funding || 0)}
                </Text>
              </View>
            )}
          </View>

          <Divider style={styles.divider} />

          {/* Project Details */}
          <View style={styles.detailsSection}>
            <Text style={styles.sectionTitle}>Detail Proyek</Text>
            
            <View style={styles.detailGrid}>
              <View style={styles.detailItem}>
                <Icon name="tag-outline" size={20} color="#666" />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Kategori</Text>
                  <Text style={styles.detailValue}>
                    {projectData.kategori || 'Umum'}
                  </Text>
                </View>
              </View>

              <View style={styles.detailItem}>
                <Icon name="currency-usd" size={20} color="#666" />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Harga Barang</Text>
                  <Text style={styles.detailValue}>
                    {formatToRupiah(projectData.harga_barang || 0)}
                  </Text>
                </View>
              </View>

              {projectData.minimum_investasi && (
                <View style={styles.detailItem}>
                  <Icon name="cash-multiple" size={20} color="#666" />
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>Minimum Investasi</Text>
                    <Text style={styles.detailValue}>
                      {formatToRupiah(projectData.minimum_investasi)}
                    </Text>
                  </View>
                </View>
              )}

              {projectData.expected_profit_percentage && (
                <View style={styles.detailItem}>
                  <Icon name="trending-up" size={20} color="#4CAF50" />
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>Estimasi Profit</Text>
                    <Text style={[styles.detailValue, { color: '#4CAF50' }]}>
                      {projectData.expected_profit_percentage}% per bulan
                    </Text>
                  </View>
                </View>
              )}

              {projectData.durasi_cicilan && (
                <View style={styles.detailItem}>
                  <Icon name="calendar-clock" size={20} color="#666" />
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>Durasi Cicilan</Text>
                    <Text style={styles.detailValue}>
                      {projectData.durasi_cicilan} bulan
                    </Text>
                  </View>
                </View>
              )}

              <View style={styles.detailItem}>
                <Icon name="account-group" size={20} color="#666" />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Jumlah Investor</Text>
                  <Text style={styles.detailValue}>
                    {projectData.investor_count || 0} investor
                  </Text>
                </View>
              </View>

              <View style={styles.detailItem}>
                <Icon name="account-group" size={20} color="#666" />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Estimasi Profit</Text>
                  <Text style={styles.detailValue}>
                    {projectData.persentase_profit}%
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Nasabah Info */}
          {projectData.nasabah_info && (
            <>
              <Divider style={styles.divider} />
              <View style={styles.nasabahSection}>
                <Text style={styles.sectionTitle}>Informasi Nasabah</Text>
                <View style={styles.nasabahInfo}>
                  <Icon name="account" size={24} color="#1EAAA6" />
                  <View style={styles.nasabahDetails}>
                    <Text style={styles.nasabahName}>
                      {projectData.nasabah_info.nama_lengkap}
                    </Text>
                    <Text style={styles.nasabahContact}>
                      {projectData.nasabah_info.nomor_wa}
                    </Text>
                  </View>
                </View>
              </View>
            </>
          )}

          {/* Recent Investors */}
          {projectData.funding_details && projectData.funding_details.length > 0 && (
            <>
              <Divider style={styles.divider} />
              <View style={styles.investorsSection}>
                <Text style={styles.sectionTitle}>Investor Terbaru</Text>
                {projectData.funding_details.slice(0, 5).map((funding, index) => (
                  <View key={index} style={styles.investorItem}>
                    <Icon name="account-circle" size={32} color="#1EAAA6" />
                    <View style={styles.investorInfo}>
                      <Text style={styles.investorName}>
                        {funding.investor?.nama_investor || 'Investor'}
                      </Text>
                      <Text style={styles.investorAmount}>
                        {formatToRupiah(funding.jumlah_investasi)}
                      </Text>
                    </View>
                    <Text style={styles.investorDate}>
                      {new Date(funding.created_at).toLocaleDateString('id-ID')}
                    </Text>
                  </View>
                ))}
              </View>
            </>
          )}
        </Card>
      </ScrollView>

      {/* Investment Button */}
      {canInvest && (
        <View style={styles.bottomContainer}>
          <View style={styles.balanceDisplay}>
            <Text style={styles.balanceDisplayLabel}>Saldo Tersedia:</Text>
            <Text style={styles.balanceDisplayValue}>
              {formatToRupiah(currentBalance.available_balance)}
            </Text>
          </View>
          <Button
            mode="contained"
            style={styles.investMainButton}
          onPress={() => setShowInvestDialog(true)}
          >
            <Icon name="trending-up" size={20} color="#fff" />
            <Text style={styles.investButtonText}> Investasi Sekarang</Text>
          </Button>
        </View>
      )}

      {isFullyFunded && (
        <View style={styles.fullyFundedContainer}>
          <Icon name="check-circle" size={24} color="#4CAF50" />
          <Text style={styles.fullyFundedText}>Proyek Telah Terdanai Penuh</Text>
        </View>
      )}

      {/* Dialogs */}
    <InvestmentDialog
        visible={showInvestDialog}
        onClose={() => setShowInvestDialog(false)}
        onProceed={onProceedInvest}
        projectName={projectData.nama_barang}
        minInvest={projectData.minimum_investasi}
        availableBalance={currentBalance.available_balance}
        expectedProfitPct={projectData.expected_profit_percentage}
        durasiCicilan={projectData.durasi_cicilan}
        remainingFunding={projectData.remaining_funding}
        formatToRupiah={formatToRupiah}
      />
      <ConfirmationDialog />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    backgroundColor: '#1EAAA6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    paddingTop: 45,
  },
  backButton: {
    padding: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  refreshButton: {
    padding: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
  },
  content: {
    flex: 1,
  },
  projectImage: {
    width: '100%',
    height: 200,
  },
  projectInfoCard: {
    margin: 15,
    padding: 20,
    borderRadius: 12,
    elevation: 3,
  },
  projectHeader: {
    marginBottom: 15,
  },
  projectTitleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 5,
  },
  projectTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
    marginRight: 10,
  },
  statusBadge: {
    backgroundColor: '#E8F5E8',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    color: '#4CAF50',
    fontSize: 12,
    fontWeight: '500',
  },
  projectCode: {
    color: '#666',
    fontSize: 14,
  },
  projectDescription: {
    color: '#666',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 15,
  },
  divider: {
    marginVertical: 15,
  },
  fundingSection: {
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  fundingAmounts: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  fundingItem: {
    flex: 1,
  },
  fundingLabel: {
    color: '#666',
    fontSize: 12,
    marginBottom: 4,
  },
  fundingValue: {
    color: '#333',
    fontSize: 16,
    fontWeight: 'bold',
  },
  progressBarContainer: {
    marginBottom: 10,
  },
  progressBarBackground: {
    height: 8,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    marginBottom: 8,
  },
  progressBarFill: {
    height: 8,
    backgroundColor: '#1EAAA6',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  remainingFunding: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFF8E1',
    padding: 10,
    borderRadius: 8,
    marginTop: 10,
  },
  remainingLabel: {
    color: '#F57C00',
    fontSize: 12,
  },
  remainingValue: {
    color: '#F57C00',
    fontSize: 14,
    fontWeight: 'bold',
  },
  detailsSection: {
    marginBottom: 15,
  },
  detailGrid: {
    gap: 12,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  detailContent: {
    marginLeft: 12,
    flex: 1,
  },
  detailLabel: {
    color: '#666',
    fontSize: 12,
  },
  detailValue: {
    color: '#333',
    fontSize: 14,
    fontWeight: '500',
    marginTop: 2,
  },
  nasabahSection: {
    marginBottom: 15,
  },
  nasabahInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F9FF',
    padding: 12,
    borderRadius: 8,
  },
  nasabahDetails: {
    marginLeft: 12,
    flex: 1,
  },
  nasabahName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  nasabahContact: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  investorsSection: {
    marginBottom: 15,
  },
  investorItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  investorInfo: {
    marginLeft: 12,
    flex: 1,
  },
  investorName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  investorAmount: {
    fontSize: 12,
    color: '#1EAAA6',
    fontWeight: 'bold',
    marginTop: 2,
  },
  investorDate: {
    fontSize: 11,
    color: '#999',
  },
  bottomContainer: {
    backgroundColor: '#fff',
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  balanceDisplay: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  balanceDisplayLabel: {
    color: '#666',
    fontSize: 12,
  },
  balanceDisplayValue: {
    color: '#1EAAA6',
    fontSize: 14,
    fontWeight: 'bold',
  },
  investMainButton: {
    backgroundColor: '#1EAAA6',
    borderRadius: 8,
    paddingVertical: 8,
  },
  investButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  fullyFundedContainer: {
    backgroundColor: '#E8F5E8',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  fullyFundedText: {
    color: '#4CAF50',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 8,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    width: '100%',
    height: 400,
  },
  confirmationModalContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    width: '100%',
    height: 400,
    // maxHeight: '60%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  closeButton: {
    padding: 4,
  },
  modalContent: {
    padding: 20,
    flex: 1,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    gap: 10,
  },
  cancelButton: {
    flex: 1,
    borderColor: '#E0E0E0',
  },
  profitInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#E8F5E8',
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
  },
  profitLabel: {
    color: '#4CAF50',
    fontSize: 12,
    fontWeight: '500',
  },
  profitValue: {
    color: '#4CAF50',
    fontSize: 14,
    fontWeight: 'bold',
  },
  calculationDivider: {
    height: 1,
    backgroundColor: '#E0E0E0',
    marginVertical: 8,
  },
  confirmationDivider: {
    height: 1,
    backgroundColor: '#E0E0E0',
    marginVertical: 8,
  },
  confirmationText: {
    fontSize: 16,
    color: '#333',
    marginBottom: 15,
  },
  dialogProjectName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  balanceInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#E8F5E8',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
  },
  balanceLabel: {
    color: '#4CAF50',
    fontSize: 12,
  },
  balanceValue: {
    color: '#4CAF50',
    fontSize: 14,
    fontWeight: 'bold',
  },
  minimumInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFF8E1',
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
  },
  minimumLabel: {
    color: '#F57C00',
    fontSize: 12,
  },
  minimumValue: {
    color: '#F57C00',
    fontSize: 14,
    fontWeight: 'bold',
  },
  inputLabel: {
    fontSize: 14,
    color: '#333',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    backgroundColor: '#fff',
    marginBottom: 15,
  },
  currencyPrefix: {
    paddingHorizontal: 12,
    color: '#666',
    fontSize: 16,
  },
  amountInput: {
    flex: 1,
    paddingVertical: 12,
    paddingRight: 12,
    fontSize: 16,
    color: '#333',
  },
  calculationInfo: {
    backgroundColor: '#F8F9FA',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
  },
  calculationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  calculationLabel: {
    color: '#666',
    fontSize: 12,
  },
  calculationValue: {
    color: '#333',
    fontSize: 12,
    fontWeight: '500',
  },
  investButton: {
    backgroundColor: '#1EAAA6',
  },
  confirmationCard: {
    padding: 15,
    marginVertical: 10,
    backgroundColor: '#F8F9FA',
  },
  confirmationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  confirmationLabel: {
    color: '#666',
    fontSize: 14,
  },
  confirmationValue: {
    color: '#333',
    fontSize: 14,
    fontWeight: '500',
  },
  confirmButton: {
    backgroundColor: '#1EAAA6',
  },
});

export default ProjectDetail;