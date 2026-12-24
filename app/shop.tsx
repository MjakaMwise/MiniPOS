import { FormScreen, useClose } from '@/components/FormScreen';
import { Button, Message, TextInput } from '@/components/ui';
import { useAppContext } from '@/context/AppContext';
import { useSaving } from '@/hooks/useSaving';
import { useTranslation } from '@/hooks/useTranslation';
import { useState } from 'react';

export default function ShopDetailsScreen() {
  const { t } = useTranslation();
  const close = useClose('/admin');
  const { settings, updateSettings } = useAppContext();
  const { saving, error, save } = useSaving();
  const [name, setName] = useState(settings.shopName);
  const [address, setAddress] = useState(settings.shopAddress);
  const [phone, setPhone] = useState(settings.shopPhone);
  const [checked, setChecked] = useState(false);

  const handleSave = () => {
    setChecked(true);
    if (!name.trim()) return;
    save(async () => {
      await updateSettings({
        shopName: name.trim(),
        shopAddress: address.trim(),
        shopPhone: phone.trim(),
      });
      close();
    });
  };

  return (
    <FormScreen title={t('shopDetails')} onClose={close}>
      <TextInput
        label={t('shopName')}
        value={name}
        onChangeText={setName}
        maxLength={60}
        error={checked && !name.trim() ? t('errShopName') : undefined}
      />
      <TextInput label={t('address')} value={address} onChangeText={setAddress} maxLength={120} />
      <TextInput
        label={t('phone')}
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        maxLength={30}
      />
      {error ? <Message text={error} /> : null}
      <Button title={saving ? t('saving') : t('save')} onPress={handleSave} disabled={saving} />
    </FormScreen>
  );
}
