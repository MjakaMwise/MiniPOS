import { TextInput } from '@/components/ui';
import type { TranslationKey } from '@/constants/i18n';
import { useTranslation } from '@/hooks/useTranslation';
import { ShopError } from '@/lib/errors';
import { checkPin } from '@/lib/pin';

interface PinFieldProps {
  label: string;
  value: string;
  onChange: (pin: string) => void;
  hint?: string;
  error?: string;
  onSubmit?: () => void;
  autoFocus?: boolean;
}

/** Digits only, shown as dots. */
export function PinField({ label, value, onChange, hint, error, onSubmit, autoFocus }: PinFieldProps) {
  return (
    <TextInput
      label={label}
      hint={hint}
      error={error}
      value={value}
      onChangeText={(text) => onChange(text.replace(/\D/g, ''))}
      onSubmitEditing={onSubmit}
      submitBehavior="submit"
      autoFocus={autoFocus}
      secureTextEntry
      keyboardType="number-pad"
      maxLength={8}
      autoComplete="off"
      textContentType="none"
      autoCorrect={false}
    />
  );
}

/** What is wrong with a new PIN, or null when it can be used. */
export function pinProblem(pin: string): TranslationKey | null {
  try {
    checkPin(pin);
    return null;
  } catch (error) {
    if (error instanceof ShopError) return error.key;
    throw error;
  }
}

interface NewPinProps {
  label: string;
  hint: string;
  pin: string;
  repeated: string;
  onChangePin: (pin: string) => void;
  onChangeRepeated: (pin: string) => void;
  /** True after the first try to save: then the fields say what is wrong */
  checked: boolean;
}

/** A new PIN is typed twice, because nobody sees what was typed. */
export function NewPinFields(props: NewPinProps) {
  const { t } = useTranslation();
  const problem = pinProblem(props.pin);
  return (
    <>
      <PinField
        label={props.label}
        hint={props.hint}
        value={props.pin}
        onChange={props.onChangePin}
        error={props.checked && problem ? t(problem) : undefined}
      />
      <PinField
        label={t('repeatPin')}
        value={props.repeated}
        onChange={props.onChangeRepeated}
        error={
          props.checked && !problem && props.repeated !== props.pin ? t('errPinRepeat') : undefined
        }
      />
    </>
  );
}
