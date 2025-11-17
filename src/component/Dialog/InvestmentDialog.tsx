import React, {useMemo, useState, useCallback} from 'react';
import {Modal, View, Text, TextInput, ScrollView, TouchableOpacity} from 'react-native';
import {Button, Card} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

type Props = {
  visible: boolean;
  onClose: () => void;
  onProceed: (amount: number) => void; // kirim balik ke parent
  projectName: string;
  minInvest?: number;
  availableBalance: number;
  expectedProfitPct?: number;
  durasiCicilan?: number;
  remainingFunding?: number;
  formatToRupiah: (n: number) => string;
};

function InvestmentDialog({
  visible, onClose, onProceed,
  projectName, minInvest, availableBalance,
  expectedProfitPct, durasiCicilan, remainingFunding,
  formatToRupiah,
}: Props) {
  const [amountStr, setAmountStr] = useState('');

  const parsedAmount = useMemo(() => {
    const n = parseFloat(amountStr.replace(/[^0-9.]/g, ''));
    return Number.isFinite(n) ? n : 0;
  }, [amountStr]);

  const validation = useMemo(() => {
    if (parsedAmount <= 0) return 'Jumlah investasi harus lebih dari 0';
    if (minInvest && parsedAmount < minInvest) return `Minimum investasi: ${formatToRupiah(minInvest)}`;
    if (parsedAmount > availableBalance) return `Saldo kurang. Tersedia: ${formatToRupiah(availableBalance)}`;
    if (remainingFunding && parsedAmount > remainingFunding) return `Melebihi sisa kebutuhan: ${formatToRupiah(remainingFunding)}`;
    return '';
  }, [parsedAmount, minInvest, availableBalance, remainingFunding, formatToRupiah]);

  const estimated = useMemo(() => {
    if (!expectedProfitPct || parsedAmount <= 0) return null;
    const perBulan = (parsedAmount * expectedProfitPct) / 100;
    const total = durasiCicilan ? perBulan * durasiCicilan : undefined;
    return {perBulan, total};
  }, [parsedAmount, expectedProfitPct, durasiCicilan]);

  const onSubmit = useCallback(() => {
    if (!validation) onProceed(parsedAmount);
  }, [validation, parsedAmount, onProceed]);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={{flex:1, backgroundColor:'rgba(0,0,0,0.5)', justifyContent:'center', padding:20}}>
        <View style={{backgroundColor:'#fff', borderRadius:12, maxHeight:'85%'}}>
          <View style={{flexDirection:'row', justifyContent:'space-between', alignItems:'center', padding:20, borderBottomWidth:1, borderBottomColor:'#E0E0E0'}}>
            <Text style={{fontSize:18, fontWeight:'bold'}}>Investasi Proyek</Text>
            <TouchableOpacity onPress={onClose}><Icon name="close" size={24} color="#666" /></TouchableOpacity>
          </View>

          <ScrollView style={{padding:20}} keyboardShouldPersistTaps="handled">
            <Text style={{fontSize:16, fontWeight:'bold', marginBottom:12}}>{projectName}</Text>

            <View style={{flexDirection:'row', justifyContent:'space-between', backgroundColor:'#E8F5E8', padding:12, borderRadius:8, marginBottom:10}}>
              <Text style={{color:'#4CAF50'}}>Saldo Tersedia:</Text>
              <Text style={{color:'#4CAF50', fontWeight:'bold'}}>{formatToRupiah(availableBalance)}</Text>
            </View>

            {minInvest ? (
              <View style={{flexDirection:'row', justifyContent:'space-between', backgroundColor:'#FFF8E1', padding:12, borderRadius:8, marginBottom:12}}>
                <Text style={{color:'#F57C00'}}>Minimum Investasi:</Text>
                <Text style={{color:'#F57C00', fontWeight:'bold'}}>{formatToRupiah(minInvest)}</Text>
              </View>
            ) : null}

            <Text style={{marginBottom:8}}>Jumlah Investasi</Text>
            <View style={{flexDirection:'row', alignItems:'center', borderWidth:1, borderColor:'#E0E0E0', borderRadius:8, backgroundColor:'#fff'}}>
              <Text style={{paddingHorizontal:12}}>Rp</Text>
              <TextInput
                style={{flex:1, paddingVertical:12, paddingRight:12}}
                value={amountStr}
                onChangeText={setAmountStr}
                placeholder="0"
                keyboardType="numeric"
                returnKeyType="done"
              />
            </View>

            {expectedProfitPct ? (
              <View style={{marginTop:12, backgroundColor:'#F8F9FA', padding:12, borderRadius:8}}>
                <View style={{flexDirection:'row', justifyContent:'space-between', marginBottom:6}}>
                  <Text>Estimasi Profit/Bulan:</Text>
                  <Text style={{fontWeight:'bold'}}>{formatToRupiah(estimated?.perBulan ?? 0)}</Text>
                </View>
                {durasiCicilan ? (
                  <View style={{flexDirection:'row', justifyContent:'space-between'}}>
                    <Text>Total Profit ({durasiCicilan} bln):</Text>
                    <Text style={{fontWeight:'bold'}}>{formatToRupiah(estimated?.total ?? 0)}</Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            {!!validation && (
              <Text style={{color:'#D32F2F', marginTop:10}}>{validation}</Text>
            )}
          </ScrollView>

          <View style={{flexDirection:'row', gap:10, padding:20, borderTopWidth:1, borderTopColor:'#E0E0E0'}}>
            <Button mode="outlined" onPress={onClose} style={{flex:1}}>Batal</Button>
            <Button mode="contained" onPress={onSubmit} disabled={!!validation || parsedAmount<=0} style={{flex:1}}>Lanjutkan</Button>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export default React.memo(InvestmentDialog);
