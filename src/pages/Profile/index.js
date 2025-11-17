import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import { View, Image, TouchableOpacity } from 'react-native';
import { Text, Card, List } from 'react-native-paper';

const Profile = ({navigation}) => {

  const [dataProf, setDataProf] = useState({})


  const getDataLocal = async () => {
    const userData = await AsyncStorage.getItem('profile');
    
    if (!userData) return;

    const usrs  = JSON.parse(userData);
    console.log('isz', usrs);
    
    setDataProf(usrs)
    
  }

  useEffect(() => {
    getDataLocal()
  }, [])
  
  return (
    <View style={{ flex: 1, backgroundColor: 'white', padding: 20 }}>
      {/* Judul */}
      <Text variant="headlineLarge" style={{ fontWeight: 'bold', marginBottom: 20 }}>
        Akun
      </Text>

      {/* Profile Card */}
      <Card style={{ borderRadius: 12, backgroundColor: '#F5F5F5', padding: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          
          <View>
            <Text variant="bodyLarge" style={{ fontWeight: 'bold' }}>
           {dataProf.nama_lengkap}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text variant="bodyMedium" style={{ color: 'gray' }}>{dataProf.nik}</Text>
            </View>
          </View>
        </View>
      </Card>

      {/* Section Akun */}
      <Text variant="titleMedium" style={{ fontWeight: 'bold', marginTop: 20, marginBottom: 10 }}>
        Akun
      </Text>

      {/* List Menu */}
      <Card style={{ borderRadius: 12, backgroundColor: '#F5F5F5' }}>
        <TouchableOpacity>
          <List.Item
            title="Informasi Pribadi"
            left={() => <List.Icon icon="lock-outline" />}
          />
        </TouchableOpacity>
        <TouchableOpacity>
          <List.Item
            title="Tentang Aplikasi"
            left={() => <List.Icon icon="compass-outline" />}
          />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => {
          AsyncStorage.clear()
          navigation.replace('Login')
        }}>
          <List.Item
            title="Logout"
            left={() => <List.Icon icon="key-outline" />}
          />
        </TouchableOpacity>
      </Card>
    </View>
  );
};

export default Profile;
