import React, { useState } from 'react';
import { View, TextInput, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, Button } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialIcons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

const SetPasswordScreen = ({ navigation, route }) => {
  const {phoneNumber} = route.params;
  const [password, setPassword] = useState('');
  const [nik, setNik] = useState('');
  const [namaLengkap, setNamaLengkap] = useState('');

  const [isInvestor, setIsInvestor] = useState(true); // Default to investor
  const [alamat, setAlamat] = useState('');
  const [noRekening, setNoRekening] = useState('');
  const [bank, setBank] = useState('');

  const [secureText, setSecureText] = useState(true);

  const handleSignup = () => {
    if(isInvestor) {
      navigation.push('InvestorSignup', {
        passwords: password,
        phoneNumber: phoneNumber
      });
    } else {
      navigation.push('RegisterCust', {
        passwords: password,
        phoneNumber: phoneNumber
      });
    }
  }
  
  return (
    <View style={styles.container}>
      {/* Tombol Back */}
      <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
        <Icon name="arrow-back" size={24} color="black" />
      </TouchableOpacity>

      {/* Judul */}
      <Text style={styles.title}>Set Password</Text>

      {/* Sub Judul */}
      <Text style={styles.subtitle}>
        Silakan buat kata sandi yang aman dengan memenuhi kriteria berikut.
      </Text>

      {/* Input Password */}
      <View style={styles.inputContainer}>
        <Text style={styles.label}>Password</Text>
        <View style={styles.passwordWrapper}>
          <TextInput
            style={styles.input}
            secureTextEntry={secureText}
            placeholder="********"
            value={password}
            onChangeText={setPassword}
          />
          <TouchableOpacity onPress={() => setSecureText(!secureText)} style={styles.icon}>
            <MaterialCommunityIcons name={secureText ? 'eye-off' : 'eye'} size={24} color="gray" />
          </TouchableOpacity>
        </View>
        <Text style={styles.hint}>Harus berisi 8 karakter</Text>
      </View>

      {/* Pilihan Pendaftaran dengan Cards */}
      <View style={styles.cardSelectionContainer}>
        <Text style={styles.cardSelectionTitle}>Pilih Jenis Pendaftaran</Text>
        
        {/* Card Investor */}
        <TouchableOpacity 
          style={[
            styles.selectionCard, 
            isInvestor && styles.selectedCard
          ]}
          onPress={() => setIsInvestor(true)}
        >
          <View style={styles.cardContent}>
            <View style={styles.cardIconContainer}>
              <Icon name="account-balance" size={28} color={isInvestor ? "white" : "#20B2AA"} />
            </View>
            <View style={styles.cardTextContainer}>
              <Text style={[styles.cardTitle, isInvestor && styles.selectedCardText]}>
                Daftar Sebagai Investor
              </Text>
              <Text style={[styles.cardDescription, isInvestor && styles.selectedCardText]}>
                Investasikan dana Anda untuk mendapatkan keuntungan
              </Text>
            </View>
            {isInvestor && (
              <View style={styles.selectedCheckmark}>
                <Icon name="check-circle" size={24} color="white" />
              </View>
            )}
          </View>
        </TouchableOpacity>

        {/* Card Kreditur */}
        <TouchableOpacity 
          style={[
            styles.selectionCard, 
            !isInvestor && styles.selectedCard
          ]}
          onPress={() => setIsInvestor(false)}
        >
          <View style={styles.cardContent}>
            <View style={styles.cardIconContainer}>
              <Icon name="credit-card" size={28} color={!isInvestor ? "white" : "#20B2AA"} />
            </View>
            <View style={styles.cardTextContainer}>
              <Text style={[styles.cardTitle, !isInvestor && styles.selectedCardText]}>
                Daftar Sebagai Kreditur
              </Text>
              <Text style={[styles.cardDescription, !isInvestor && styles.selectedCardText]}>
                Dapatkan pembiayaan untuk kebutuhan Anda
              </Text>
            </View>
            {!isInvestor && (
              <View style={styles.selectedCheckmark}>
                <Icon name="check-circle" size={24} color="white" />
              </View>
            )}
          </View>
        </TouchableOpacity>
      </View>

      {/* Tombol Lanjutkan */}
      <View style={{ flex: 1 }} />
      <Button mode="contained" style={styles.continueButton} onPress={handleSignup}>
        Lanjutkan
      </Button>
    </View>
  );
};

export default SetPasswordScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
    padding: 20,
  },
  backButton: {
    position: 'absolute',
    top: 20,
    left: 20,
    padding: 10,
    borderRadius: 50,
    backgroundColor: '#F5F5F5',
    zIndex: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: 'black',
    textAlign: 'center',
    marginTop: 10,
  },
  subtitle: {
    fontSize: 14,
    color: 'gray',
    textAlign: 'center',
    marginTop: 30,
    marginBottom: 20,
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: 'bold',
    color: 'black',
    marginBottom: 5,
  },
  passwordWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingHorizontal: 10,
  },
  input: {
    flex: 1,
    height: 50,
    fontSize: 16,
    color: 'black'
  },
  icon: {
    padding: 10,
  },
  hint: {
    fontSize: 12,
    color: 'gray',
    marginTop: 5,
  },
  cardSelectionContainer: {
    marginVertical: 20,
  },
  cardSelectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#333',
  },
  selectionCard: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    overflow: 'hidden',
    elevation: 2,
  },
  selectedCard: {
    backgroundColor: '#20B2AA',
    borderColor: '#20B2AA',
  },
  cardContent: {
    flexDirection: 'row',
    padding: 16,
    alignItems: 'center',
  },
  cardIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#E6F7F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  cardTextContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 12,
    color: '#666',
  },
  selectedCardText: {
    color: 'white',
  },
  selectedCheckmark: {
    marginLeft: 8,
  },
  continueButton: {
    width: '100%',
    backgroundColor: '#20B2AA',
    borderRadius: 10,
    paddingVertical: 10,
  },
});