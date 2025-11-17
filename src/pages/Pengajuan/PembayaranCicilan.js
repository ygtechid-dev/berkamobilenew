import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Card, Button, RadioButton } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

const PembayaranCicilan = ({ navigation, route }) => {
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('qris');
  
  // Extract route params with default values
  const { 
    itemId, 
    paymentId, 
    angsuran_ke, 
    amount, 
    dueDate,
    isPartial = false,
    fullAmount = 0
  } = route.params || {};
  
  // Format to Rupiah
  const formatRupiah = (value) => {
    return `Rp ${Math.round(Number(value)).toLocaleString('id-ID')}`;
  };
  
  // Format date
  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    const options = { day: 'numeric', month: 'long', year: 'numeric' };
    return date.toLocaleDateString('id-ID', options);
  };
  
  // Process payment based on selected method
  const processPayment = () => {
    if (selectedPaymentMethod === 'qris') {
      // For QRIS payment - Add partial payment info if applicable
      navigation.navigate('QRISBayarCicil', {
        dataParams: {
          itemId,
          paymentId,
          angsuran_ke,
          amount,
          dueDate,
          isPartial: isPartial,  // Flag for partial payment
          fullAmount: isPartial ? fullAmount : amount  // Original amount if partial
        }
      });
    } else if (selectedPaymentMethod === 'transfer') {
      // For bank transfer - Add partial payment info if applicable
      navigation.navigate('TransferBankCicilan', {
        dataParams: {
          itemId,
          paymentId,
          angsuran_ke,
          amount,
          dueDate,
          isPartial: isPartial,
          fullAmount: isPartial ? fullAmount : amount
        }
      });
    }
  };
  
  return (
    <View style={styles.container}>
      <ScrollView>
        <Card style={styles.card}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Icon name="arrow-left" size={24} color="#333" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>
              {isPartial ? 'Pembayaran Sebagian' : 'Pembayaran Cicilan'}
            </Text>
            <View style={{ width: 24 }} />
          </View>
          
          <View style={styles.content}>
            <Text style={styles.sectionTitle}>Detail Pembayaran</Text>
            
            <View style={styles.paymentDetailsContainer}>
              <Text style={styles.paymentLabel}>Angsuran Ke</Text>
              <Text style={styles.paymentValue}>{angsuran_ke}</Text>
              
              <View style={styles.divider} />
              
              <Text style={styles.paymentLabel}>Jatuh Tempo</Text>
              <Text style={styles.paymentValue}>{formatDate(dueDate)}</Text>
              
              {isPartial && (
                <>
                  <View style={styles.divider} />
                  <View style={styles.partialPaymentInfo}>
                    <Text style={styles.paymentLabel}>Total Tagihan</Text>
                    <Text style={styles.paymentFullValue}>{formatRupiah(fullAmount)}</Text>
                    
                    <Text style={styles.paymentLabel}>Jumlah Dibayarkan</Text>
                    <Text style={styles.paymentValue}>{formatRupiah(amount)}</Text>
                    
                    <Text style={styles.paymentLabel}>Sisa Pembayaran</Text>
                    <Text style={styles.paymentRemainingValue}>
                      {formatRupiah(fullAmount - amount)}
                    </Text>
                  </View>
                </>
              )}
              
              <View style={styles.divider} />
              
              <View style={styles.totalSection}>
                <Text style={styles.totalLabel}>Total Pembayaran</Text>
                <Text style={styles.totalValue}>{formatRupiah(amount)}</Text>
              </View>
            </View>
            
            <Text style={styles.sectionTitle}>Metode Pembayaran</Text>
            
            <RadioButton.Group
              onValueChange={value => setSelectedPaymentMethod(value)}
              value={selectedPaymentMethod}
            >
              <Card style={styles.methodCard}>
                <TouchableOpacity 
                  onPress={() => setSelectedPaymentMethod('qris')}
                  style={styles.methodItem}
                >
                  <View style={styles.methodLeft}>
                    <Icon name="qrcode" size={24} color="#1EAAA6" />
                    <Text style={styles.methodText}>QRIS</Text>
                  </View>
                  <RadioButton.Android value="qris" color="#1EAAA6" />
                </TouchableOpacity>
              </Card>
              
              <Card style={styles.methodCard}>
                <TouchableOpacity 
                  onPress={() => setSelectedPaymentMethod('transfer')}
                  style={styles.methodItem}
                >
                  <View style={styles.methodLeft}>
                    <Icon name="bank" size={24} color="#1EAAA6" />
                    <Text style={styles.methodText}>Transfer Bank</Text>
                  </View>
                  <RadioButton.Android value="transfer" color="#1EAAA6" />
                </TouchableOpacity>
              </Card>
            </RadioButton.Group>
            
            <Button
              mode="contained"
              style={styles.payButton}
              labelStyle={styles.payButtonLabel}
              onPress={processPayment}
            >
              Bayar Sekarang
            </Button>
          </View>
        </Card>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 0,
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  content: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  paymentDetailsContainer: {
    backgroundColor: '#F9F9F9',
    borderRadius: 10,
    padding: 15,
    marginBottom: 25,
  },
  paymentLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  paymentValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  paymentFullValue: {
    fontSize: 16,
    color: '#777',
    textDecorationLine: 'line-through',
    marginBottom: 10,
  },
  paymentRemainingValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FF9800',
    marginBottom: 10,
  },
  divider: {
    height: 1,
    backgroundColor: '#EEEEEE',
    marginVertical: 12,
  },
  partialPaymentInfo: {
    backgroundColor: '#F0FFF0',
    padding: 10,
    borderRadius: 6,
    borderLeftWidth: 3,
    borderLeftColor: '#1EAAA6',
  },
  totalSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 5,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  totalValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1EAAA6',
  },
  methodCard: {
    marginBottom: 10,
    elevation: 2,
  },
  methodItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
  },
  methodLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  methodText: {
    fontSize: 16,
    marginLeft: 15,
    color: '#333',
  },
  payButton: {
    backgroundColor: '#1EAAA6',
    marginTop: 20,
    paddingVertical: 5,
    borderRadius: 30,
  },
  payButtonLabel: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default PembayaranCicilan;