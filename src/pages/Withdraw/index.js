import React, { useState, useEffect } from "react";
import { ImageBackground, Alert, ActivityIndicator } from "react-native";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from "react-native";
import { Card, Button, TextInput, Switch } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { API_URL } from "../../context/APIUrl";
import axios from "axios";

const Withdraw = ({ navigation, route }) => {
  const { userData, balanceUser } = route.params;
  const [amount, setAmount] = useState("");
  const [formattedAmount, setFormattedAmount] = useState("");
  const [isEnabled, setIsEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasPendingWithdrawal, setHasPendingWithdrawal] = useState(false);
  const [pendingWithdrawalData, setPendingWithdrawalData] = useState(null);
  const [initialLoading, setInitialLoading] = useState(true);

  // API WhatsApp Configuration
  const WA_API_URL = 'https://app.notif.my.id/api/v2/send-message';
  const WA_API_KEY = '8NOH52TIhEzcE8ubso1759837121236';

  console.log('====================================');
  console.log('pwid', pendingWithdrawalData);
  console.log('====================================');

  // Generate random OTP for verification
  const generateOTP = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
  };
  
  const randomOTP = generateOTP();
  
  const toggleSwitch = () => setIsEnabled((previousState) => !previousState);

  const quickAmounts = ["10%", "50%", "100%"];

  // Fungsi untuk mengirim pesan WhatsApp
  const sendWhatsAppMessage = async (phoneNumber, message) => {
    try {
      const response = await axios.post(WA_API_URL, {
        apikey: WA_API_KEY,
        mtype: 'text',
        receiver: phoneNumber,
        text: message
      });
      
      console.log('WhatsApp message sent successfully:', response.data);
      return true;
    } catch (error) {
      console.error('Error sending WhatsApp message:', error);
      // Tidak throw error agar proses tetap lanjut meskipun WA gagal
      return false;
    }
  };

  // Check if user has pending withdrawals
  useEffect(() => {
    const checkPendingWithdrawals = async () => {
      setInitialLoading(true);
      try {
        // Determine user_id and user_type based on userData structure
        const userId = userData.user_investor ? userData.user_investor_id : userData.id;
        const userType = userData.user_investor ? "investor" : "nasabah";
        
        // Use the new API endpoint format
        const response = await axios.get(`${API_URL}/api/withdraw/${userId}/${userType}?status=pending`);
        
        if (response.data.status === 'success' && response.data.data && response.data.data.length > 0) {
          setHasPendingWithdrawal(true);
          setPendingWithdrawalData(response.data.data[0]);
        } else {
          setHasPendingWithdrawal(false);
          // Set default amount to 100,000
          handleAmountChange("100000");
        }
      } catch (error) {
        console.error("Error checking pending withdrawals:", error);
        // Set default amount even if error occurs
        handleAmountChange("100000");
      } finally {
        setInitialLoading(false);
      }
    };

    checkPendingWithdrawals();
  }, [userData.id]);
  
  // Format to Rupiah for display
  const formatToRupiah = (amount) => {
    // Handle empty or non-numeric values
    if (!amount || isNaN(parseFloat(amount))) return "Rp 0";
    
    // Ensure amount is a number
    const numAmount = typeof amount === 'string' ? parseFloat(amount.replace(/[^\d]/g, '')) : amount;
    
    // Format number with thousand separators
    const formattedNumber = numAmount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    
    // Add 'Rp ' prefix
    return `Rp ${formattedNumber}`;
  };
  
  // Handle amount change and store numeric value
  const handleAmountChange = (text) => {
    // Remove any non-numeric characters
    const numericValue = text.replace(/[^\d]/g, '');
    
    // Store numeric value
    setAmount(numericValue);
    
    // Update formatted display value
    setFormattedAmount(formatToRupiah(numericValue));
  };
  
  // Handle quick amount selections
  const handleQuickAmount = (percentage) => {
    if (!balanceUser || !balanceUser.total_balance) return;
    
    const totalBalance = parseFloat(balanceUser.total_balance);
    let newAmount = 0;
    
    if (percentage === "10%") {
      newAmount = Math.floor(totalBalance * 0.1);
    } else if (percentage === "50%") {
      newAmount = Math.floor(totalBalance * 0.5);
    } else if (percentage === "100%") {
      newAmount = Math.floor(totalBalance);
    }
    
    handleAmountChange(newAmount.toString());
  };

  // Handle withdraw request submission
  const handleWithdraw = async () => {
    // Validate input
    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert("Error", "Silakan masukkan jumlah penarikan yang valid");
      return;
    }
    
    // Check minimum withdrawal amount (e.g. Rp 50,000)
    if (parseFloat(amount) < 500) {
      Alert.alert("Error", "Jumlah minimum penarikan adalah Rp 50.000");
      return;
    }
    
    // Check if amount exceeds available balance
    if (parseFloat(amount) > parseFloat(balanceUser.available_balance)) {
      Alert.alert("Error", "Jumlah penarikan melebihi saldo yang tersedia");
      return;
    }
    
    // Confirm withdrawal
    Alert.alert(
      "Konfirmasi Penarikan",
      `Anda akan menarik dana sebesar ${formatToRupiah(amount)} ke rekening ${userData.user_investor.bank_transfer} ${userData.user_investor.nomor_rekening}. Lanjutkan?`,
      [
        {
          text: "Batal",
          style: "cancel"
        },
        {
          text: "Lanjutkan",
          onPress: async () => {
            try {
              setLoading(true);
              setError(null);

              console.log("Withdraw req:", {
                user_id: userData.user_investor ? userData.user_investor_id : userData.id,
                user_type: userData.user_investor ? "investor" : "nasabah",
                amount: parseFloat(amount),
                account_number: userData.user_investor ? userData.user_investor.nomor_rekening : userData.noRekening,
                bank_name: userData.user_investor ? userData.user_investor.bank_transfer : userData.bank,
                account_name: userData?.user_investor?.nama_lengkap,
                notes: `Penarikan dana`
              });

              // Step 1: Create withdraw request in database
              const withdrawResponse = await axios.post(`${API_URL}/api/withdraw`, {
                user_id: userData.user_investor ? userData.user_investor_id : userData.id,
                user_type: userData.user_investor ? "investor" : "nasabah",
                amount: amount,
                amount_withdraw: parseFloat(amount),
                account_number: userData.user_investor ? userData.user_investor.nomor_rekening : userData.noRekening,
                bank_name: userData.user_investor ? userData.user_investor.bank_transfer : userData.bank,
                account_name: userData?.user_investor?.nama_lengkap,
                notes: `Penarikan dana`
              });

              if (withdrawResponse.data.status === 'success') {
                console.log('====================================');
                console.log('wdrespon', withdrawResponse);
                console.log('====================================');

                // Step 2: Update user balance by reducing the withdrawal amount
                try {
                  const balanceUpdateResponse = await axios.post(
                    `${API_URL}/api/admin/balance/adjust`,
                    {
                      user_id: userData.user_investor ? userData.user_investor_id : userData.id,
                      user_type: userData.user_investor ? "investor" : "nasabah",
                      amount: parseFloat(amount),
                      type: 'subtract',
                      description: 'withdraw mobile',
                      admin_id: '0000'
                    }
                  );
                  
                  console.log("Balance update response:", balanceUpdateResponse.data);
                  
                  if (balanceUpdateResponse.data.status !== 'success') {
                    throw new Error("Gagal memperbarui saldo. Penarikan dibatalkan.");
                  } else {
                    Alert.alert('Berhasil', 'Penarikan Berhasil, Silahkan Menunggu Konfirmasi dari Admin 1-3 Hari Kerja');
                  }
                } catch (balanceError) {
                  console.error("Balance update error:", balanceError.response);
                  throw new Error("Gagal memperbarui saldo. Penarikan dibatalkan.");
                }
                
                // Step 3: Send WhatsApp notification to admin using new API
                try {
                  const adminPhone = "6289518002012"; // Admin phone number without @s.whatsapp.net
                  const notificationMessage = `*PESAN PERMINTAAN WITHDRAW BERKANIAGA APP*\n\n` +
                        `ID Permintaan: #${withdrawResponse.data.data.id}\n` +
                        `Nama: ${userData.nama_lengkap}\n` +
                        `Jumlah: ${formatToRupiah(amount)}\n` +
                        `Bank: ${userData.bank}\n` +
                        `No. Rekening: ${userData.noRekening}\n` +
                        `Silahkan ubah status jika sudah di transfer melalui Portal Admin`;
                  
                  await sendWhatsAppMessage(adminPhone, notificationMessage);
                  
                  // Navigate to success screen
                  navigation.replace('WithdrawSuccess', {
                    withdrawData: withdrawResponse.data.data,
                    userData: userData
                  });
                } catch (waError) {
                  console.error("WhatsApp notification error:", waError);
                  // Still continue even if WhatsApp notification fails
                  navigation.replace('WithdrawSuccess', {
                    withdrawData: withdrawResponse.data.data,
                    userData: userData
                  });
                }
              } else {
                throw new Error(withdrawResponse.data.message || "Gagal membuat permintaan penarikan");
              }
            } catch (error) {
              console.error("Withdraw error:", error);
              setError(error.response?.data?.message || error.message || "Terjadi kesalahan saat memproses penarikan");
              
              Alert.alert(
                "Gagal Memproses Penarikan",
                error.response?.data?.message || error.message || "Terjadi kesalahan saat memproses penarikan"
              );
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  // If still loading, show spinner
  if (initialLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1EAAA6" />
        <Text style={styles.loadingText}>Memeriksa status penarikan...</Text>
      </View>
    );
  }

  // Render header dan balance card (tampilan atas) untuk semua state
  const renderHeaderWithBalance = () => (
    <ImageBackground source={require("../../assets/bground.png")} style={styles.headerBackground}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconButton} onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Tarik Dana</Text>
        <View style={styles.iconButton}>
          {/* Empty view for alignment */}
        </View>
      </View>
      <Card style={styles.balanceCard}>
        <View style={styles.rowBetween}>
          <Text style={styles.balanceLabel}>Saldo Tersedia</Text>
        </View>
        <Text style={styles.balanceAmount}>{formatToRupiah(balanceUser.available_balance)}</Text>
      </Card>
    </ImageBackground>
  );

  // If user has pending withdrawal, show locked screen WITH balance card
  if (hasPendingWithdrawal) {
    return (
      <View style={styles.container}>
        {renderHeaderWithBalance()}

        <ScrollView style={styles.scrollView}>
          <View style={styles.pendingContainer}>
            <View style={styles.pendingIconContainer}>
              <Icon name="clock-outline" size={80} color="#1EAAA6" />
            </View>
            <Text style={styles.pendingTitle}>Penarikan Sedang Diproses</Text>
            <Text style={styles.pendingSubtitle}>
              Anda memiliki permintaan penarikan yang sedang diproses
            </Text>
            
            <Card style={styles.pendingCard}>
              <Text style={styles.pendingLabel}>Jumlah Penarikan</Text>
              <Text style={styles.pendingAmount}>
                {formatToRupiah(pendingWithdrawalData?.amount || 0)}
              </Text>
              
              <Divider style={styles.divider} />
              
              <View style={styles.pendingDetail}>
                <Text style={styles.pendingDetailLabel}>Bank</Text>
                <Text style={styles.pendingDetailValue}>
                  {pendingWithdrawalData?.bank_name || userData.bank || ""}
                </Text>
              </View>
              
              <View style={styles.pendingDetail}>
                <Text style={styles.pendingDetailLabel}>No. Rekening</Text>
                <Text style={styles.pendingDetailValue}>
                  {pendingWithdrawalData?.account_number || userData.noRekening || ""}
                </Text>
              </View>
              
              <View style={styles.pendingDetail}>
                <Text style={styles.pendingDetailLabel}>Tanggal Permintaan</Text>
                <Text style={styles.pendingDetailValue}>
                  {pendingWithdrawalData?.created_at 
                    ? new Date(pendingWithdrawalData.created_at).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric'
                      })
                    : "-"}
                </Text>
              </View>
            </Card>
            
            <Text style={styles.pendingInfo}>
              Mohon tunggu hingga proses penarikan selesai sebelum melakukan penarikan dana baru.
              Status penarikan akan diperbarui dalam 1-3 hari kerja.
            </Text>
            
            <Button 
              mode="contained" 
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              Kembali ke Beranda
            </Button>
          </View>
        </ScrollView>
      </View>
    );
  }

  // Regular withdraw screen if no pending withdrawal
  return (
    <View style={styles.container}>
      <ScrollView>
        {renderHeaderWithBalance()}

        <View style={styles.transferSection}>
          <Text style={styles.transferLabel}>Transfer Ke</Text>
          <Text style={styles.transferDetail}>{userData.user_investor.bank_transfer + " - " + userData.user_investor.nomor_rekening + " - " + userData.user_investor.nama_lengkap}</Text>
        </View>

        <View style={styles.amountSection}>
          <Text style={styles.amountLabel}>Set Jumlah</Text>
          <Text style={styles.subtitle}>Berapa yang akan anda Tarik?</Text>
          <TextInput
            style={styles.amountInput}
            keyboardType="numeric"
            value={formattedAmount}
            onChangeText={handleAmountChange}
          />
          {error && <Text style={styles.errorText}>{error}</Text>}
          <View style={styles.infoContainer}>
            <Icon name="information-outline" size={20} color="#A0A0A0" />
            <Text style={styles.infoText}>
              Penarikan minimum Rp 50.000. Biaya penarikan 0%. Penarikan diproses dalam 1-3 hari kerja.
            </Text>
          </View>
        </View>
      </ScrollView>

      <Button 
        mode="contained" 
        style={styles.withdrawButton} 
        onPress={handleWithdraw}
        loading={loading}
        disabled={loading || !amount || parseFloat(amount) <= 0 || parseFloat(amount) > parseFloat(balanceUser.total_balance)}
      >
        {loading ? "Memproses..." : "Tarik Saldo"}
      </Button>
    </View>
  );
};

// Divider component
const Divider = ({ style }) => {
  return (
    <View style={[{ height: 1, backgroundColor: '#E0E0E0', marginVertical: 10 }, style]} />
  );
};

const styles = StyleSheet.create({
  // ... (styles tetap sama seperti sebelumnya)
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: "#F5F5F5",
  },
  loadingText: {
    marginTop: 10,
    color: "#1EAAA6",
    fontSize: 16,
  },
  pendingContainer: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 30,
    paddingTop: 60,
  },
  pendingIconContainer: {
    backgroundColor: 'rgba(30, 170, 166, 0.1)',
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  pendingTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1E1E1E',
    marginBottom: 10,
    textAlign: 'center',
  },
  pendingSubtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  pendingCard: {
    width: '100%',
    padding: 15,
    marginVertical: 10,
    borderRadius: 10,
  },
  pendingLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  pendingAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1EAAA6',
    marginBottom: 5,
  },
  divider: {
    marginVertical: 15,
  },
  pendingDetail: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 5,
  },
  pendingDetailLabel: {
    fontSize: 14,
    color: '#666',
  },
  pendingDetailValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  pendingInfo: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginVertical: 20,
    fontStyle: 'italic',
  },
  backButton: {
    backgroundColor: "#1EAAA6",
    borderRadius: 30,
    marginTop: 20,
    paddingVertical: 8,
    width: '100%',
  },
  headerBackground: {
    height: 200,
    paddingBottom: 20,
    borderBottomLeftRadius: 20, 
    borderBottomRightRadius: 20,
    overflow: 'hidden'
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    marginTop: 16,
  },
  headerTitle: {
    fontSize: 18,
    color: "#fff",
    fontWeight: "bold",
  },
  iconButton: {
    padding: 10,
    borderRadius: 50,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  balanceCard: {
    backgroundColor: "#4CD080",
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 10,
    marginTop: 40,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  balanceLabel: {
    fontSize: 14,
    color: "#fff",
  },
  balanceAmount: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#fff",
    marginTop: 10,
  },
  transferSection: {
    paddingHorizontal: 20,
    marginTop: 30,
  },
  transferLabel: {
    fontSize: 14,
    color: "#A0A0A0",
  },
  transferDetail: {
    fontSize: 16,
    fontWeight: "bold",
    color: 'black'
  },
  amountSection: {
    paddingHorizontal: 20,
    marginTop: 20,
  },
  amountLabel: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#1E1E1E",
  },
  subtitle: {
    fontSize: 14,
    color: "#A0A0A0",
    marginBottom: 10,
  },
  amountInput: {
    fontSize: 24,
    fontWeight: "bold",
    borderBottomWidth: 2,
    borderBottomColor: "#1EAAA6",
    paddingVertical: 5,
    backgroundColor: "transparent",
    textAlign: "center",
    color: "#333",
  },
  withdrawButton: {
    backgroundColor: "#1EAAA6",
    borderRadius: 30,
    margin: 20,
    paddingVertical: 10,
  },
  errorText: {
    color: 'red',
    marginTop: 10,
    textAlign: 'center',
  },
  infoContainer: {
    flexDirection: 'row',
    backgroundColor: '#F8F9FA',
    padding: 12,
    borderRadius: 8,
    marginTop: 20,
    alignItems: 'flex-start',
  },
  infoText: {
    color: '#A0A0A0',
    fontSize: 12,
    flex: 1,
    marginLeft: 8,
  },
});

export default Withdraw;