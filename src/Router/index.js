
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { StyleSheet } from 'react-native';
import Home from '../pages/Home';
import Login from '../pages/Login';

import SplashScreen from '../pages/SplashScreen';

import MyTabBar from '../component/MyTabBar';
import List from '../pages/List';
import ListFlight from '../pages/List/ListFlight';
import PassengerForm from '../pages/List/PassengerForm';
import CheckoutScreen from '../pages/List/CheckoutScreen';
import SuccessSubmissionScreen from '../pages/List/SuccessSubmissionScreen';
import ListHotel from '../pages/List/ListHotel';
import BookingScreen from '../pages/List/BookingScreen';
import TripScreen from '../pages/List/TripScreen';
import Profile from '../pages/Profile';
import GetStarted from '../pages/Login/GetStarted';
import VerifikasiWhatsApp from '../pages/Login/VerifikasiWhatsApp';
import Panduan from '../pages/Login/Panduan';
import SetPasswordScreen from '../pages/Login/SetPasswordScreen';
import InvestorSignup from '../pages/Login/InvestorSignUp';
import VerifPage from '../pages/Login/VerifPage';
import BookProject from '../pages/BookProject';
import TransactionSuccess from '../pages/BookProject/TransactionSuccess';
import Topup from '../pages/Topup';
import TopupBank from '../pages/Topup/TopupBank';
import BankInstruction from '../pages/Topup/BankInstruction';
import TopupSuccess from '../pages/Topup/TopupSuccess';
import Withdraw from '../pages/Withdraw';
import WithdrawSuccess from '../pages/Withdraw/WithdrawSuccess';
import PaymentHistory from '../pages/PaymentHistory';
import InvestasiReport from '../pages/PaymentHistory/InvestasiReport';
import RegisterCust from '../pages/Login/RegisterCust';
import VerifPageCust from '../pages/Login/VerifPageCust';
import HomeCust from '../pages/Home/HomeCust';
import Pengajuan from '../pages/Pengajuan';
import PengajuanSuccess from '../pages/Pengajuan/PengajuanSuccess';
import RiwayatPengajuan from '../pages/Pengajuan/RiwayatPengajuan';
import DetailCicilan from '../pages/Pengajuan/DetailCicilan';
// import PembayaranCicilan from '../pages/Pengajuan/PembayaranCicilan';
import BankInstruksiCicilan from '../pages/Pengajuan/BankInstruksiCicilan';
import PembayaranBerhasil from '../pages/Pengajuan/PembayaranBerhasil';
import QRISPaymentScreen from '../pages/Topup/QRISPaymentScreen';
import TopupQRIS from '../pages/Topup/TopupQRIS';
import PengajuanConfirmedSuccess from '../pages/Pengajuan/PengajuanConfirmedSuccess';
import ConfirmationReview from '../pages/Pengajuan/ConfirmationReview';
import QRISBayarCicil from '../pages/Pengajuan/QRISBayarCicil';
import PengajuanVerification from '../pages/Pengajuan/PengajuanVerification';
import PembayaranMultiCicilan from '../pages/Pengajuan/PembayaranMultiCicilan';
import VerifikasiLogin from '../pages/Login/VerifikasiLogin';
import PembayaranCicilan from '../pages/Topup/PembayaranCicilan';
import PaymentQRIS from '../pages/Topup/PaymentQRIS';
import PaymentRetail from '../pages/Topup/PaymentRetail';
import PaymentVA from '../pages/Topup/PaymentVA';
import TopupVA from '../pages/Topup/TopupVA';
import ProjectDetail from '../pages/BookProject/ProjectDetail';



// import Login from '../screen/Login';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();


// const MyTabs = () => {
//   return (
//     <Tab.Navigator tabBar={props => <MyTabBar {...props} />} screenOptions={{ headerShown: false }}>
//       <Tab.Screen name="Beranda" title="Tes" component={Home} />
//       <Tab.Screen name="Menu" component={TripScreen} />
//       <Tab.Screen name="Profil" component={Profile} />

//       {/* <Tab.Screen name="Setting" component={Home} /> */}
     
     

//     </Tab.Navigator>
//   );
// }
const Router = () => {
  return (
    <Stack.Navigator initialRouteName="SplashScreen">
       
        <Stack.Screen
        name="Splash"
        component={SplashScreen}
        options={{headerShown: false}}
    />
     <Stack.Screen
      name="Home"
      component={Home}
      options={{headerShown: false}}
    />
     <Stack.Screen
      name="ListFlight"
      component={ListFlight}
      options={{headerShown: false}}
    />
    
    <Stack.Screen
      name="Login"
      component={Login}
      options={{headerShown: false}}
    />
     
     <Stack.Screen
      name="GetStarted"
      component={GetStarted}
      options={{headerShown: false}}
    />
     
      
        <Stack.Screen
      name="DetailRBM"
      component={List}
      options={{headerShown: false}}
    />
      <Stack.Screen
      name="BookProject"
      component={BookProject}
      options={{headerShown: false}}
    />
          <Stack.Screen
      name="PassengerForm"
      component={PassengerForm}
      options={{headerShown: false}}
    />
        <Stack.Screen
      name="CheckoutScreen"
      component={CheckoutScreen}
      options={{headerShown: false}}
    />
      <Stack.Screen
      name="SuccessSubmissionScreen"
      component={SuccessSubmissionScreen}
      options={{headerShown: false}}
    />
        <Stack.Screen
      name="ListHotel"
      component={ListHotel}
      options={{headerShown: false}}
    />
       <Stack.Screen
      name="VerifikasiWhatsApp"
      component={VerifikasiWhatsApp}
      options={{headerShown: false}}
    />
     <Stack.Screen
     
      name="BookingScreen"
      component={BookingScreen}
      options={{headerShown: false}}
    />
       <Stack.Screen
     
     name="Panduan"
     component={Panduan}
     options={{headerShown: false}}
   />
        <Stack.Screen
     
     name="SetPasswordScreen"
     component={SetPasswordScreen}
     options={{headerShown: false}}
   />

<Stack.Screen
     
     name="InvestorSignup"
     component={InvestorSignup}
     options={{headerShown: false}}
   />

<Stack.Screen
     
     name="VerifPage"
     component={VerifPage}
     options={{headerShown: false}}
   />

<Stack.Screen
     
     name="TransactionSuccess"
     component={TransactionSuccess}
     options={{headerShown: false}}
   />
   

   <Stack.Screen
     
     name="Topup"
     component={Topup}
     options={{headerShown: false}}
   />
    
    <Stack.Screen
     
     name="TopupQRIS"
     component={TopupQRIS}
     options={{headerShown: false}}
   />

<Stack.Screen
     
     name="TopupBank"
     component={TopupBank}
     options={{headerShown: false}}
   />

<Stack.Screen
     
     name="BankInstruction"
     component={BankInstruction}
     options={{headerShown: false}}
   />

<Stack.Screen
     
     name="TopupSuccess"
     component={TopupSuccess}
     options={{headerShown: false}}
   />
   

   <Stack.Screen
     
     name="Withdraw"
     component={Withdraw}
     options={{headerShown: false}}
   />
     <Stack.Screen
     
     name="WithdrawSuccess"
     component={WithdrawSuccess}
     options={{headerShown: false}}
   />
   
   <Stack.Screen
     
     name="PaymentHistory"
     component={PaymentHistory}
     options={{headerShown: false}}
   />

<Stack.Screen
     
     name="InvestasiReport"
     component={InvestasiReport}
     options={{headerShown: false}}
   />
   

   <Stack.Screen
     
     name="RegisterCust"
     component={RegisterCust}
     options={{headerShown: false}}
   />

<Stack.Screen
     
     name="VerifPageCust"
     component={VerifPageCust}
     options={{headerShown: false}}
   />

<Stack.Screen
     
     name="HomePageCust"
     component={HomeCust}
     options={{headerShown: false}}
   />

<Stack.Screen
     
     name="Pengajuan"
     component={Pengajuan}
     options={{headerShown: false}}
   />

   <Stack.Screen
     
     name="TopupVA"
     component={TopupVA}
     options={{headerShown: false}}
   />

<Stack.Screen
     
     name="PengajuanSuccess"
     component={PengajuanSuccess}
     options={{headerShown: false}}
   />

<Stack.Screen
     
     name="RiwayatPengajuan"
     component={RiwayatPengajuan}
     options={{headerShown: false}}
   />
   <Stack.Screen
     
     name="ProjectDetail"
     component={ProjectDetail}
     options={{headerShown: false}}
   />

<Stack.Screen
     
     name="DetailCicilan"
     component={DetailCicilan}
     options={{headerShown: false}}
   />
   <Stack.Screen
     
     name="PembayaranCicilan"
     component={PembayaranCicilan}
     options={{headerShown: false}}
   />


  <Stack.Screen
     
     name="PaymentQRIS"
     component={PaymentQRIS}
     options={{headerShown: false}}
   />


  <Stack.Screen
     
     name="PaymentVA"
     component={PaymentVA}
     options={{headerShown: false}}
   />


  <Stack.Screen
     
     name="PaymentRetail"
     component={PaymentRetail}
     options={{headerShown: false}}
   />

<Stack.Screen
     
     name="BankInstruksiCicilan"
     component={BankInstruksiCicilan}
     options={{headerShown: false}}
   />

<Stack.Screen
     
     name="PembayaranBerhasil"
     component={PembayaranBerhasil}
     options={{headerShown: false}}
   />
   <Stack.Screen
     
     name="QRISPaymentScreen"
     component={QRISPaymentScreen}
     options={{headerShown: false}}
   />
    <Stack.Screen
     
     name="PengajuanConfirmedSuccess"
     component={PengajuanConfirmedSuccess}
     options={{headerShown: false}}
   />
    <Stack.Screen
     
     name="ConfirmationReview"
     component={ConfirmationReview}
     options={{headerShown: false}}
   />
   
   <Stack.Screen
     
     name="QRISBayarCicil"
     component={QRISBayarCicil}
     options={{headerShown: false}}
   />
   
   <Stack.Screen
     
     name="PembayaranMultiCicilan"
     component={PembayaranMultiCicilan}
     options={{headerShown: false}}
   />
    <Stack.Screen
     
     name="PengajuanVerification"
     component={PengajuanVerification}
     options={{headerShown: false}}
   />
     <Stack.Screen
     
     name="VerifikasiLogin"
     component={VerifikasiLogin}
     options={{headerShown: false}}
   />
   
    </Stack.Navigator>
  )
}

export default Router

const styles = StyleSheet.create({})