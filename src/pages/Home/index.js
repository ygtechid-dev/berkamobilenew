import React, { useEffect, useState, useCallback } from 'react';
import { View, ScrollView, Image, ActivityIndicator, BackHandler, Alert } from 'react-native';
import { Text, Button, Card, Modal } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Logo from '../../assets/berkasmall.png';
import { TouchableOpacity } from 'react-native';
import { StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API_URL } from '../../context/APIUrl';
import { useFocusEffect } from '@react-navigation/native';

const Home = ({navigation}) => {
  const [userData, setUserData] = useState({})
  const [userBalance, setUserBalance] = useState({})
  const [dataInves, setDataInvest] = useState([])
  const [loading, setLoading] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [balanceLoading, setBalanceLoading] = useState(false)
  const [pendingPayments, setPendingPayments] = useState([])
  const [showPendingAlert, setShowPendingAlert] = useState(false)
  // Fungsi untuk menangani tombol back
  const handleBackPress = () => {
    Alert.alert(
      'Keluar Aplikasi',
      'Apakah Anda yakin ingin keluar dari aplikasi?',
      [
        {
          text: 'Tidak',
          onPress: () => null,
          style: 'cancel'
        },
        {
          text: 'Ya',
          onPress: () => BackHandler.exitApp()
        }
      ],
      { cancelable: false }
    );
    return true;
  };

  // Menggunakan useFocusEffect untuk menambahkan BackHandler saat layar fokus
  useFocusEffect(
    useCallback(() => {
      BackHandler.addEventListener('hardwareBackPress', handleBackPress);
      return () => {
        BackHandler.removeEventListener('hardwareBackPress', handleBackPress);
      };
    }, [])
  );

  // Fokus effect untuk mendapatkan data
  useFocusEffect(
    useCallback(() => {
      getDataUser();
      return () => {
        // Cleanup jika diperlukan
      };
    }, [])
  );

  const ServiceButton = ({ icon, label, pressed }) => {
    return (
      <TouchableOpacity style={styles.button} onPress={pressed}>
        <Icon name={icon} size={24} color="#fff" />
        <Text style={styles.text}>{label}</Text>
      </TouchableOpacity>
    );
  };

  // Get user balance from balance API
  const getUserBalance = async (userId) => {
    try {
      setBalanceLoading(true);
      const response = await axios.get(`${API_URL}/api/balance/${userId}/investor`);
      
      console.log('balancc', response.data.data);
      
      if (response.data.data) {
        setUserBalance(response.data.data);
        console.log('User Balance:', response.data.data);
      }
    } catch (error) {
      console.error('Error getting balance:', error.response?.data || error.message);
      // Set default balance if error
      setUserBalance({
        current_balance: 0,
        available_balance: 0,
        held_balance: 0,
        total_topup: 0,
        total_withdraw: 0
      });
    } finally {
      setBalanceLoading(false);
    }
  };

  // Get available projects for investment
  const getAvailableProjects = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/project/status/funding-available`);
      
      if (response.data.data) {
        console.log('Available Projects:', response.data.data);
        setDataInvest(response.data.data);
      }
    } catch (error) {
      console.error('Error getting projects:', error.response?.data || error.message);
      setDataInvest([]);
    }
  };


   const getPendingPayments = async (userId) => {
    try {
      const response = await axios.get(`${API_URL}/api/topup/pending/${userId}`);
      
      if (response.data.status === 'success' && response.data.data.length > 0) {
        setPendingPayments(response.data.data);
        setShowPendingAlert(true);
        console.log('Pending payments:', response.data.data);
      } else {
        setPendingPayments([]);
        setShowPendingAlert(false);
      }
    } catch (error) {
      console.error('Error fetching pending payments:', error);
      setPendingPayments([]);
      setShowPendingAlert(false);
    }
  };



  const getDataUser = async () => {
    setLoading(true);
    
    try {
      const user = await AsyncStorage.getItem('@user_data');
      const usrs = JSON.parse(user);
      console.log('User Data from Storage:', usrs);

      // Get investor data
      const response = await axios.get(`${API_URL}/api/investor/${usrs.investor_data.id_investor}`);
      console.log('Investor API Response123:', response.data.data);
      
      const investorData = response.data.data;
      setUserData(investorData);

      // Get user balance using user_investor_id
      if (investorData.user_investor_id) {
        await getUserBalance(investorData.user_investor_id);
         await getPendingPayments(investorData.user_investor_id);
      }

      // Get available projects
      await getAvailableProjects();

      setLoading(false);
      
    } catch (error) {
      setLoading(false);
      console.error('Error getting user data:', error.response?.data || error.message);
      Alert.alert('Error', 'Terjadi kesalahan saat mengambil data user');
    }
  };
  

    const handlePendingPayment = (payment) => {
    if (payment.payment_method === 'va') {
      // Reconstruct VA data for TopupVA screen
      const vaData = {
        vaNumber: payment.va_number,
        Channel: payment.payment_channel,
        expired: payment.expired_at
      };

      const transactionData = {
        transaction_id: payment.transaction_id,
        order_id: payment.order_id
      };

      navigation.push('TopupVA', {
        vaData: vaData,
        transactionData: transactionData,
        originalAmount: payment.amount,
        adminFee: payment.admin_fee,
        totalAmount: payment.total_amount,
        isTopup: true,
        userData: userData
      });
    } else if (payment.payment_method === 'retail') {
      // Handle retail payments if needed
      Alert.alert('Info', 'Silakan bayar di gerai dengan kode pembayaran yang telah diberikan');
    }

    setShowPendingAlert(false);
  };

  const formatTimeRemaining = (expiredAt) => {
    const now = new Date();
    const expiry = new Date(expiredAt);
    const diff = expiry - now;
    
    if (diff <= 0) return 'Expired';
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    return `${hours}h ${minutes}m`;
  };

  // Function to format payment method display
  const formatPaymentMethod = (method, channel) => {
    if (method === 'va') {
      return `${channel.toUpperCase()} Virtual Account`;
    } else if (method === 'retail') {
      return channel.charAt(0).toUpperCase() + channel.slice(1);
    }
    return method;
  };

  // Add the Pending Payment Alert Component
  const PendingPaymentAlert = () => {
    if (!showPendingAlert || pendingPayments.length === 0) return null;

    return (
      <Card style={styles.pendingPaymentCard}>
        <View style={styles.pendingPaymentHeader}>
          <Icon name="clock-alert" size={24} color="#FF6B35" />
          <Text style={styles.pendingPaymentTitle}>Pembayaran Menunggu</Text>
          <TouchableOpacity onPress={() => setShowPendingAlert(false)}>
            <Icon name="close" size={20} color="#666" />
          </TouchableOpacity>
        </View>
        
        <Text style={styles.pendingPaymentDescription}>
          Anda memiliki {pendingPayments.length} pembayaran yang belum diselesaikan
        </Text>

        {pendingPayments.slice(0, 2).map((payment, index) => (
          <TouchableOpacity 
            key={index}
            style={styles.pendingPaymentItem}
            onPress={() => handlePendingPayment(payment)}
          >
            <View style={styles.pendingPaymentInfo}>
              <Text style={styles.pendingPaymentAmount}>
                {formatToRupiah(payment.total_amount)}
              </Text>
              <Text style={styles.pendingPaymentMethod}>
                {formatPaymentMethod(payment.payment_method, payment.payment_channel)}
              </Text>
              <Text style={styles.pendingPaymentTime}>
                Sisa waktu: {formatTimeRemaining(payment.expired_at)}
              </Text>
            </View>
            <View style={styles.pendingPaymentAction}>
              <Text style={styles.pendingPaymentActionText}>Bayar</Text>
              <Icon name="chevron-right" size={20} color="#1EAAA6" />
            </View>
          </TouchableOpacity>
        ))}

        {pendingPayments.length > 2 && (
          <TouchableOpacity style={styles.seeAllPendingButton}>
            <Text style={styles.seeAllPendingText}>
              Lihat {pendingPayments.length - 2} pembayaran lainnya
            </Text>
          </TouchableOpacity>
        )}
      </Card>
    );
  }

  const formatToRupiah = (amount) => {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(numAmount)) return 'Rp 0';
    
    const formattedNumber = numAmount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return `Rp ${formattedNumber}`;
  };

  const calculateFundingPercentage = (totalFunded, targetFunding) => {
    if (!targetFunding || targetFunding === 0) return 0;
    return Math.min((totalFunded / targetFunding) * 100, 100);
  };
  
  // Tampilan untuk akun yang sedang diverifikasi
  if (isVerifying) {
    return (
      <View style={styles.verifyingContainer}>
        <View style={styles.verifyingHeader}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Icon name="arrow-left" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.verifyingHeaderText}>Verifikasi Akun</Text>
          <View style={{width: 24}} />
        </View>
        
        <View style={styles.verifyingContent}>
          <View style={styles.iconContainer}>
            <Icon name="account-clock" size={80} color="#1EAAA6" />
          </View>
          
          <Text style={styles.verifyingTitle}>Akun Sedang Diverifikasi</Text>
          <Text style={styles.verifyingDescription}>
            Terima kasih telah mendaftar di Berkaniaga. Tim kami sedang memverifikasi
            data Anda. Proses ini umumnya membutuhkan waktu 1-2 hari kerja.
          </Text>
          
          <Card style={styles.verifyingCard}>
            <View style={styles.verifyingCardRow}>
              <Icon name="account" size={24} color="#1EAAA6" />
              <View style={styles.verifyingCardInfo}>
                <Text style={styles.verifyingCardTitle}>Informasi Akun</Text>
                <Text style={styles.verifyingCardValue}>
                  {userData?.user_investor?.nama_lengkap || 'Memuat...'}
                </Text>
              </View>
            </View>
            
            <View style={styles.verifyingDivider} />
            
            <View style={styles.verifyingCardRow}>
              <Icon name="phone" size={24} color="#1EAAA6" />
              <View style={styles.verifyingCardInfo}>
                <Text style={styles.verifyingCardTitle}>Nomor Telepon</Text>
                <Text style={styles.verifyingCardValue}>
                  {userData?.user_investor?.nomor_hp || 'Memuat...'}
                </Text>
              </View>
            </View>
          </Card>
          
          <Text style={styles.verifyingNote}>
            Kami akan memberitahu Anda melalui WhatsApp ketika akun Anda telah diverifikasi.
            Terima kasih atas kesabaran Anda.
          </Text>
          
          <Button 
            mode="outlined" 
            style={styles.contactButton}
            onPress={() => {/* Tambahkan fungsi untuk menghubungi dukungan */}}
          >
            Hubungi Dukungan
          </Button>
        </View>
      </View>
    );
  }

  // Tampilan home normal jika user sudah terverifikasi
  return (
    <>
      <ScrollView style={{ flex: 1, backgroundColor: 'white', padding: 20 }}>
        {/* Header */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <View>
            <Image source={Logo} />
            <Text style={{ fontSize: 20, fontWeight: 'bold', marginTop: 14 }}>
              Hello, {userData?.user_investor?.nama_lengkap || 'Investor'}
            </Text>
            <Text style={{ color: 'gray', marginTop: 5 }}>Saldo Saat Ini</Text>
          </View>
          <View>
            <TouchableOpacity 
              style={{
                backgroundColor: 'transparent',
                borderWidth: 1, 
                borderColor: 'grey', 
                marginTop: 10, 
                marginLeft: 100, 
                marginBottom: 40, 
                padding: 10, 
                borderRadius: 10, 
                width: 40 
              }} 
              onPress={async() => {
                await AsyncStorage.clear();
                navigation.push('Login');
              }}
            >
              <Icon name="logout" size={20} color="black" />
            </TouchableOpacity>
            
            {balanceLoading ? (
              <ActivityIndicator size="small" color="#1EAAA6" />
            ) : (
              <Text style={{ fontSize: 24, fontWeight: 'bold' }}>
                {formatToRupiah(userBalance.available_balance || userBalance.available_balance)}
              </Text>
            )}
          </View>
        </View>

        {/* Balance Info Cards */}
        <View style={{ flexDirection: 'row', marginTop: 20, marginBottom: 10 }}>
          <Card style={[styles.balanceCard, { backgroundColor: '#E8F5E8', marginRight: 10 }]}>
            <Text style={styles.balanceCardLabel}>Tersedia</Text>
            <Text style={styles.balanceCardValue}>
              {formatToRupiah(userBalance.available_balance || 0)}
            </Text>
          </Card>
          
          <Card style={[styles.balanceCard, { backgroundColor: '#FFF8E1' }]}>
            <Text style={styles.balanceCardLabel}>Diinvestasikan</Text>
            <Text style={styles.balanceCardValue}>
              {formatToRupiah(userData.total_investment || 0)}
            </Text>
          </Card>
        </View>
        {pendingPayments.status !== "success" &&
            <PendingPaymentAlert />
        }
            
        {/* Action Buttons */}
        <Card style={styles.container}>
          <View style={styles.row}>
            <ServiceButton 
              icon="bank-transfer-out" 
              label="Tarik Dana" 
              pressed={() => navigation.push('Withdraw', {
                userData: userData,
                balanceUser: userBalance
              })} 
            />
            <View style={styles.divider} />
            <ServiceButton 
              icon="bank-transfer-in" 
              label="Top Up" 
              pressed={() => navigation.push('Topup', {
                userData: userData,
                balanceUser: userBalance
              })}
            />
            <View style={styles.divider} />
            <ServiceButton 
              icon="history" 
              label="History" 
              pressed={() => navigation.push('PaymentHistory', {
                userData: userData,
                balanceUser: userBalance
              })}
            />
          </View>
        </Card>

        {/* Investment Summary */}
        <Card style={styles.investmentSummaryCard}>
          <Text style={styles.investmentSummaryTitle}>Ringkasan Investasi</Text>
          <View style={styles.investmentSummaryRow}>
            <View style={styles.investmentSummaryItem}>
              <Text style={styles.investmentSummaryLabel}>Total Investasi</Text>
              <Text style={styles.investmentSummaryValue}>
                {formatToRupiah(userData.total_investment || 0)}
              </Text>
            </View>
            <View style={styles.investmentSummaryItem}>
              <Text style={styles.investmentSummaryLabel}>Keuntungan</Text>
              <Text style={[styles.investmentSummaryValue, { color: '#4CAF50' }]}>
                {formatToRupiah((userData.profit || 0) + (userData.profit_berjalan || 0))}
              </Text>
            </View>
          </View>
        </Card>
        
        {/* Project Tersedia */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20 }}>
          <Text style={{ color: 'gray', fontSize: 16, fontWeight: 'bold' }}>PROYEK TERSEDIA</Text>
          <TouchableOpacity onPress={() => navigation.push('AllProjects')}>
            <Text style={{ color: '#1EAAA6', fontSize: 14 }}>Lihat Semua</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#1EAAA6" style={{ marginTop: 20 }} />
        ) : dataInves.length > 0 ? (
          dataInves.slice(0, 5).map((project, index) => {
            const fundingPercentage = calculateFundingPercentage(
              project.total_funded || 0, 
              project.target_funding || 0
            );
            
            return (
              <Card 
                key={index}
                style={{ marginVertical: 8, padding: 15, backgroundColor: '#E6F4F1' }} 
                onPress={() => navigation.push('ProjectDetail', {
                  projectData: project,
                  userData: userData,
                  userBalance: userBalance
                })}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Image 
                    source={{ uri: project.url_foto_project || 'https://via.placeholder.com/60' }} 
                    style={{ width: 60, height: 60, borderRadius: 10 }} 
                  />
                  <View style={{ flex: 1, marginLeft: 15 }}>
                    <Text style={{ fontWeight: 'bold', marginBottom: 5, fontSize: 16 }}>
                      {project.nama_barang}
                    </Text>
                    <Text style={{ color: 'gray', marginBottom: 5, fontSize: 12 }}>
                      {formatToRupiah(project.total_funded || 0)} dari{' '}
                      <Text style={{ fontWeight: 'bold', color: '#1EAAA6' }}>
                        {formatToRupiah(project.target_funding || 0)}
                      </Text>
                    </Text>
                    
                    {/* Progress Bar */}
                    <View style={{ 
                      height: 8, 
                      backgroundColor: '#E0E0E0', 
                      borderRadius: 4, 
                      marginTop: 5 
                    }}>
                      <View style={{ 
                        height: 8, 
                        backgroundColor: '#1EAAA6', 
                        borderRadius: 4, 
                        width: `${Math.min(fundingPercentage, 100)}%` 
                      }} />
                    </View>
                    
                    <Text style={{ fontSize: 11, color: '#666', marginTop: 3 }}>
                      {fundingPercentage.toFixed(1)}% terdanai
                    </Text>
                  </View>
                  <Icon name="chevron-right" size={24} color="black" />
                </View>
              </Card>
            );
          })
        ) : (
          <Card style={{ marginTop: 20, padding: 20, alignItems: 'center' }}>
            <Icon name="folder-open" size={48} color="#ccc" />
            <Text style={{ color: '#666', marginTop: 10, textAlign: 'center' }}>
              Tidak ada proyek yang tersedia saat ini
            </Text>
          </Card>
        )}
   
        {/* Promo & Informasi */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginVertical: 10, marginTop: 30 }}>
          <Text style={{ fontWeight: 'bold', marginBottom: 10 }}>Promo & Informasi</Text>
        </View>
        <Card style={{ backgroundColor: '#004D40', padding: 20, borderRadius: 10, marginBottom: 30 }}>
          <Text style={{ color: '#20B2AA', fontWeight: 'bold' }}>Panduan</Text>
          <Text style={{ color: 'white', fontSize: 16, fontWeight: 'bold' }}>
            Cara Berinvestasi di Berkaniaga
          </Text>
          <Text style={{ color: 'white' }}>Pelajari selengkapnya!</Text>
        </Card>
      </ScrollView>
      
      <Modal visible={loading && !balanceLoading}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <ActivityIndicator size="large" color="#1EAAA6" />
          <Text style={{ color: 'white', marginTop: 10 }}>Memuat data...</Text>
        </View>
      </Modal>
    </>
  );
};

export default Home;

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#1EAAA6",
    borderRadius: 12,
    paddingVertical: 15,
    paddingHorizontal: 10,
    marginTop: 16
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  button: {
    flex: 1,
    alignItems: "center",
  },
  text: {
    color: "#fff",
    fontSize: 14,
    marginTop: 5,
  },
  divider: {
    width: 1,
    height: 40,
    backgroundColor: "#fff",
    opacity: 0.5,
  },
  
  // Balance cards styles
  balanceCard: {
    flex: 1,
    padding: 15,
    borderRadius: 10,
    elevation: 2,
  },
  balanceCardLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 5,
  },
  balanceCardValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },

  // Investment summary styles
  investmentSummaryCard: {
    marginTop: 15,
    padding: 15,
    borderRadius: 10,
    backgroundColor: '#F8F9FA',
  },
  investmentSummaryTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  investmentSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  investmentSummaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  investmentSummaryLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 5,
  },
  investmentSummaryValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  
  // Verifying styles (same as before)
  verifyingContainer: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  verifyingHeader: {
    backgroundColor: '#1EAAA6',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  backButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 25,
    padding: 8,
  },
  verifyingHeaderText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  verifyingContent: {
    flex: 1,
    padding: 20,
    alignItems: 'center',
  },
  iconContainer: {
    backgroundColor: 'rgba(30, 170, 166, 0.1)',
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  verifyingTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1E1E1E',
    marginBottom: 10,
    textAlign: 'center',
  },
  verifyingDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  verifyingCard: {
    width: '100%',
    padding: 15,
    marginVertical: 10,
    borderRadius: 10,
    elevation: 3,
  },
  verifyingCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  verifyingCardInfo: {
    marginLeft: 15,
    flex: 1,
  },
  verifyingCardTitle: {
    fontSize: 12,
    color: '#666',
  },
  verifyingCardValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  verifyingDivider: {
    height: 1,
    backgroundColor: '#E0E0E0',
  },
  verifyingNote: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 20,
    marginBottom: 20,
  },
  contactButton: {
    borderColor: '#1EAAA6',
    borderRadius: 30,
    width: '100%',
  },
   pendingPaymentCard: {
    backgroundColor: '#FFF8E1',
    borderLeftWidth: 4,
    borderLeftColor: '#FF6B35',
    padding: 15,
    marginVertical: 10,
    borderRadius: 10,
    elevation: 2,
  },
  pendingPaymentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  pendingPaymentTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FF6B35',
    flex: 1,
    marginLeft: 10,
  },
  pendingPaymentDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 15,
  },
  pendingPaymentItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E8E8E8',
  },
  pendingPaymentInfo: {
    flex: 1,
  },
  pendingPaymentAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E1E1E',
    marginBottom: 2,
  },
  pendingPaymentMethod: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  pendingPaymentTime: {
    fontSize: 11,
    color: '#FF6B35',
    fontWeight: '500',
  },
  pendingPaymentAction: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pendingPaymentActionText: {
    fontSize: 14,
    color: '#1EAAA6',
    fontWeight: '500',
    marginRight: 5,
  },
  seeAllPendingButton: {
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E8E8E8',
    marginTop: 5,
  },
  seeAllPendingText: {
    fontSize: 14,
    color: '#1EAAA6',
    fontWeight: '500',
  },
});