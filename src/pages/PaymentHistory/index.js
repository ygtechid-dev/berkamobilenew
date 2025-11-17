import React, { useState, useEffect } from "react";
import { ImageBackground, TextInput, ActivityIndicator, RefreshControl } from "react-native";
import { View, Text, Image, TouchableOpacity, StyleSheet, Alert } from "react-native";
import { Card, Button, Divider } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import BackGS from "../../assets/bground.png";
import { ScrollView } from "react-native";
import axios from "axios";
import { API_URL } from "../../context/APIUrl";

const PaymentHistory = ({ navigation, route }) => {
  const { userData, balanceUser, activeTab = 'all' } = route.params;
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [transactionData, setTransactionData] = useState([]);
  const [currentBalance, setCurrentBalance] = useState(balanceUser || {});
  const [investmentData, setInvestmentData] = useState([]);
  const [selectedTab, setSelectedTab] = useState(activeTab);

  // Format currency to Rupiah
  const formatRupiah = (number) => {
    const numAmount = typeof number === 'string' ? parseFloat(number) : number;
    if (isNaN(numAmount)) return '0';
    return new Intl.NumberFormat('id-ID').format(numAmount);
  };

  // Format date
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const day = date.getDate();
    const month = date.toLocaleString('id-ID', { month: 'short' });
    const year = date.getFullYear();
    const hours = date.getHours();
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const formattedHours = hours % 12 || 12;
    
    return `${day} ${month} ${year} • ${formattedHours}:${minutes} ${ampm}`;
  };

  // Fetch current balance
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

  // Fetch balance history (topup/withdraw transactions)
  const fetchBalanceHistory = async () => {
    try {
      console.log('userr', userData.user_investor_id);
      
      const response = await axios.get(
        `${API_URL}/api/balance/${userData.user_investor_id}/investor/history`
      );
      
      console.log('dddd', response.data);
      
      if (response.data.data.length > 0) {
        const history = response.data.data || [];
        
        // Transform balance history to transaction format
        const balanceTransactions = history.map(item => ({
          id: `balance-${item.id}`,
          type: item.transaction_type, // 'topup', 'withdraw', 'hold', 'release'
          title: getTransactionTitle(item.transaction_type, item.description),
          description: item.description,
          amount: Math.abs(item.amount),
          created_at: item.created_at,
          status: 'completed',
          reference_type: item.reference_type,
          reference_id: item.reference_id,
          metadata: item.metadata
        }));

        return balanceTransactions;
      }
      return [];
    } catch (error) {
      console.error('Error fetching balance history:', error);
      return [];
    }
  };

  // Fetch investment history
  const fetchInvestmentHistory = async () => {
    try {
      const response = await axios.get(
        `${API_URL}/api/project/investor/${userData.id_investor}/investments`
      );
      
      if (response.data.status === 'success') {
        const investments = response.data.data || [];
        
        // Transform investment data to transaction format
        const investmentTransactions = investments.map(item => ({
          id: `investment-${item.id}`,
          type: 'investment',
          title: `Investasi: ${item.project_barang?.nama_barang || 'Project'}`,
          description: `Kode: ${item.kode_investasi}`,
          amount: item.jumlah_investasi,
          created_at: item.created_at,
          status: item.status_transfer?.toLowerCase() || 'pending',
          project_data: item.project_barang,
          investment_code: item.kode_investasi,
          project_id: item.project_id
        }));

        setInvestmentData(investmentTransactions);
        return investmentTransactions;
      }
      return [];
    } catch (error) {
      console.error('Error fetching investment history:', error);
      return [];
    }
  };

  // Get transaction title based on type
  const getTransactionTitle = (type, description) => {
    switch (type) {
      case 'topup':
        return 'Top Up Saldo';
      case 'withdraw':
        return 'Penarikan Dana';
      case 'hold':
        return 'Dana Ditahan';
      case 'release':
        return 'Dana Dilepas';
      default:
        return description || 'Transaksi';
    }
  };

  // Fetch all transaction data
  const fetchAllTransactions = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch balance and investment data concurrently
      const [balanceTransactions, investmentTransactions] = await Promise.all([
        fetchBalanceHistory(),
        fetchInvestmentHistory()
      ]);

      // Combine and sort all transactions by date
      const allTransactions = [...balanceTransactions, ...investmentTransactions]
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

      setTransactionData(allTransactions);
      
      // Also fetch current balance
      await fetchCurrentBalance();
      
    } catch (err) {
      console.error("Error fetching transaction history:", err);
      setError("Error loading transaction data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Handle refresh
  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAllTransactions();
    setRefreshing(false);
  };

  // Load data on component mount
  useEffect(() => {
    fetchAllTransactions();
    
    // Add a listener for when screen comes into focus to refresh data
    const unsubscribe = navigation.addListener('focus', () => {
      fetchAllTransactions();
    });
    
    return unsubscribe;
  }, [navigation]);

  // Filter transactions based on selected tab
  const getFilteredTransactions = () => {
    switch (selectedTab) {
      case 'topup':
        return transactionData.filter(t => t.type === 'topup');
      case 'withdraw':
        return transactionData.filter(t => t.type === 'withdraw');
      case 'investments':
        return transactionData.filter(t => t.type === 'investment');
      default:
        return transactionData;
    }
  };

  // Get transaction icon based on type
  const getTransactionIcon = (type) => {
    switch (type) {
      case 'topup':
        return 'bank-transfer-in';
      case 'withdraw':
        return 'bank-transfer-out';
      case 'investment':
        return 'trending-up';
      case 'hold':
        return 'lock';
      case 'release':
        return 'lock-open';
      default:
        return 'cash';
    }
  };

  // Get transaction color based on type
  const getTransactionColor = (type) => {
    switch (type) {
      case 'topup':
        return '#4CAF50';
      case 'withdraw':
        return '#F44336';
      case 'investment':
        return '#FF9800';
      case 'hold':
        return '#9E9E9E';
      case 'release':
        return '#2196F3';
      default:
        return '#666';
    }
  };

  // Calculate total investment from investment data
  const totalInvestment = investmentData
    .filter(inv => inv.status === 'confirmed')
    .reduce((total, inv) => total + inv.amount, 0);

  const filteredTransactions = getFilteredTransactions();

  return (
    <View style={styles.container}>
      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View>
          <ImageBackground source={BackGS} style={{ height: 200 }}>
            <View style={styles.header}>
              <TouchableOpacity style={styles.iconButton} onPress={() => navigation.goBack()}>
                <Icon name="arrow-left" size={24} color="#fff" />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Riwayat Transaksi</Text>
              <TouchableOpacity style={styles.iconButton} onPress={onRefresh}>
                <Icon name="refresh" size={24} color="#fff" />
              </TouchableOpacity>
            </View>
          </ImageBackground>

          {/* Balance and Investment Cards */}
          <Card style={styles.card}>
            <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
              <Card style={styles.cardDeb}>
                <View style={styles.containerDeb}>
                  <Text style={styles.titleCard}>Saldo Tersedia</Text>
                </View>
                <Text style={styles.descCard}>
                  Rp {formatRupiah(currentBalance.available_balance || 0)}
                </Text>
              </Card>
              <Card style={styles.cardDeb}>
                <View style={styles.containerDeb}>
                  <Text style={styles.titleCard}>Total Investasi</Text>
                </View>
                <Text style={styles.descCard}>
                  Rp {formatRupiah(totalInvestment)}
                </Text>
              </Card>
            </View>

            {/* Additional Balance Info */}
            <View style={styles.balanceInfoContainer}>
              <View style={styles.balanceInfoRow}>
                <View style={styles.balanceInfoItem}>
                  <Text style={styles.balanceInfoLabel}>Saldo Total</Text>
                  <Text style={styles.balanceInfoValue}>
                    Rp {formatRupiah(currentBalance.current_balance || 0)}
                  </Text>
                </View>
                <View style={styles.balanceInfoItem}>
                  <Text style={styles.balanceInfoLabel}>Dana Ditahan</Text>
                  <Text style={styles.balanceInfoValue}>
                    Rp {formatRupiah(currentBalance.held_balance || 0)}
                  </Text>
                </View>
              </View>
            </View>

            {/* Filter Tabs */}
            <View style={styles.tabContainer}>
              <TouchableOpacity 
                style={[styles.tab, selectedTab === 'all' && styles.activeTab]}
                onPress={() => setSelectedTab('all')}
              >
                <Text style={[styles.tabText, selectedTab === 'all' && styles.activeTabText]}>
                  Semua
                </Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.tab, selectedTab === 'topup' && styles.activeTab]}
                onPress={() => setSelectedTab('topup')}
              >
                <Text style={[styles.tabText, selectedTab === 'topup' && styles.activeTabText]}>
                  Top Up
                </Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.tab, selectedTab === 'investments' && styles.activeTab]}
                onPress={() => setSelectedTab('investments')}
              >
                <Text style={[styles.tabText, selectedTab === 'investments' && styles.activeTabText]}>
                  Investasi
                </Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.tab, selectedTab === 'withdraw' && styles.activeTab]}
                onPress={() => setSelectedTab('withdraw')}
              >
                <Text style={[styles.tabText, selectedTab === 'withdraw' && styles.activeTabText]}>
                  Withdraw
                </Text>
              </TouchableOpacity>
            </View>
           
            {/* Transaction History Section */}
            <Text style={{ fontSize: 18, fontWeight: "bold", marginTop: 25, color: 'black' }}>
              Riwayat Transaksi {selectedTab !== 'all' && `(${selectedTab.charAt(0).toUpperCase() + selectedTab.slice(1)})`}
            </Text>

            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#23A6A5" />
                <Text style={styles.loadingText}>Memuat data transaksi...</Text>
              </View>
            ) : error ? (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{error}</Text>
                <TouchableOpacity style={styles.retryButton} onPress={onRefresh}>
                  <Text style={styles.retryButtonText}>Coba Lagi</Text>
                </TouchableOpacity>
              </View>
            ) : filteredTransactions.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Icon name="database-off" size={50} color="#6B7280" />
                <Text style={styles.emptyText}>
                  {selectedTab === 'all' ? 'Belum ada transaksi' : `Belum ada transaksi ${selectedTab}`}
                </Text>
              </View>
            ) : (
              // Transaction list
              filteredTransactions.map((transaction, index) => (
                <TouchableOpacity 
                  key={transaction.id || index} 
                  style={styles.transactionItem}
                  onPress={() => {
                    if (transaction.type === 'investment' && transaction.project_data) {
                      navigation.navigate('ProjectDetail', {
                        projectData: transaction.project_data,
                        userData: userData,
                        userBalance: currentBalance
                      });
                    }
                  }}
                >
                  <View style={styles.transactionLeft}>
                    <View style={[styles.iconContainer, { backgroundColor: getTransactionColor(transaction.type) + '20' }]}>
                      <Icon 
                        name={getTransactionIcon(transaction.type)} 
                        size={24} 
                        color={getTransactionColor(transaction.type)} 
                      />
                    </View>
                    <View style={styles.transactionInfo}>
                      <Text style={styles.transactionTitle}>
                        {transaction.title}
                      </Text>
                      <Text style={styles.transactionDescription}>
                        {transaction.description}
                      </Text>
                      <Text style={styles.transactionDate}>
                        {formatDate(transaction.created_at)}
                      </Text>
                    </View>
                  </View>
                  
                  <View style={styles.transactionRight}>
                    <Text style={[
                      styles.transactionAmount, 
                      { color: getTransactionColor(transaction.type) }
                    ]}>
                      {transaction.type === 'topup' || transaction.type === 'release' ? '+' : '-'}
                      Rp {formatRupiah(transaction.amount)}
                    </Text>
                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(transaction.status) + '20' }]}>
                      <Text style={[styles.statusText, { color: getStatusColor(transaction.status) }]}>
                        {getStatusText(transaction.status)}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </Card>
        </View>
      </ScrollView>
    </View>
  );
};

// Helper functions for status
const getStatusColor = (status) => {
  switch (status?.toLowerCase()) {
    case 'completed':
    case 'confirmed':
      return '#4CAF50';
    case 'pending':
      return '#FF9800';
    case 'failed':
    case 'rejected':
      return '#F44336';
    default:
      return '#9E9E9E';
  }
};

const getStatusText = (status) => {
  switch (status?.toLowerCase()) {
    case 'completed':
    case 'confirmed':
      return 'Selesai';
    case 'pending':
      return 'Pending';
    case 'failed':
    case 'rejected':
      return 'Gagal';
    default:
      return 'Unknown';
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  scrollContent: {
    flexGrow: 1,
  },
  cardDeb: {
    backgroundColor: "#23A6A5",
    borderRadius: 15,
    padding: 15,
    width: 150,
    height: 100,
  },
  containerDeb: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  titleCard: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
  },
  descCard: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
    marginTop: 10
  },
  header: {
    paddingVertical: 15,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  iconButton: {
    padding: 10,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    borderRadius: 50,
  },
  headerTitle: {
    fontSize: 18,
    color: "#fff",
    fontWeight: "bold",
  },
  card: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    padding: 20,
    elevation: 2,
    marginTop: -110,
    minHeight: 600,
  },
  balanceInfoContainer: {
    marginTop: 15,
    padding: 15,
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
  },
  balanceInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  balanceInfoItem: {
    flex: 1,
    alignItems: 'center',
  },
  balanceInfoLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  balanceInfoValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
  },
  tabContainer: {
    flexDirection: 'row',
    marginTop: 20,
    backgroundColor: '#F8F9FA',
    borderRadius: 25,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: '#23A6A5',
  },
  tabText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  activeTabText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  loadingContainer: {
    padding: 30,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: "#6B7280",
    fontSize: 14,
  },
  errorContainer: {
    padding: 30,
    alignItems: 'center',
  },
  errorText: {
    color: "#DC3545",
    marginBottom: 15,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: "#23A6A5",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  retryButtonText: {
    color: "white",
    fontWeight: "bold",
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    marginTop: 10,
    color: "#6B7280",
    fontSize: 16,
  },
  transactionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  transactionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 2,
  },
  transactionDescription: {
    fontSize: 12,
    color: "#666",
    marginBottom: 2,
  },
  transactionDate: {
    fontSize: 11,
    color: "#999",
  },
  transactionRight: {
    alignItems: 'flex-end',
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
});

export default PaymentHistory;