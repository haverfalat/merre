import { ChevronDown } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { controls, fonts, radii, useTheme } from '~/lib/theme';
import { Choice } from './Choice';
import { ModalFrame } from './ModalFrame';
import { ModalHeader } from './ModalHeader';
import type { SelectProps } from './Select.types';
import { Text } from './Text';

export function Select({ label, value, options, onChange }: SelectProps) {
  const c = useTheme();
  const [open, setOpen] = useState(false);
  const current = options.find((option) => option.value === value)?.label;
  const close = () => setOpen(false);
  return (
    <>
      <Pressable
        accessibilityRole="combobox"
        accessibilityLabel={label}
        accessibilityValue={{ text: current }}
        aria-expanded={open}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(true)}
        style={{
          minHeight: controls.compact + 2,
          paddingHorizontal: 12,
          paddingVertical: 8,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          borderWidth: 1,
          borderColor: c.border,
          backgroundColor: c.surface,
          borderRadius: radii.control,
        }}
      >
        <Text numberOfLines={1} style={{ flex: 1, fontSize: 14 }}>
          {current}
        </Text>
        <ChevronDown size={14} color={c.secondary} />
      </Pressable>
      <ModalFrame visible={open} onClose={close} maxWidth={560}>
        <ModalHeader title={label} onClose={close} />
        <ScrollView
          showsVerticalScrollIndicator
          keyboardShouldPersistTaps="handled"
          bounces={false}
          overScrollMode="never"
          contentInsetAdjustmentBehavior="never"
          contentContainerStyle={{ paddingBottom: 4 }}
        >
          {options.map((option, idx) => (
            <Choice
              key={option.value}
              kind="radio"
              variant="row"
              label={[option.label, option.description].filter(Boolean).join(', ')}
              checked={value === option.value}
              onPress={() => {
                onChange(option.value);
                close();
              }}
              style={{
                minHeight: 46,
                paddingHorizontal: 14,
                paddingVertical: 10,
                borderRadius: 0,
                borderWidth: 0,
                borderBottomWidth: idx < options.length - 1 ? 1 : 0,
                borderColor: c.border,
                backgroundColor: value === option.value ? c.surface : 'transparent',
              }}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text
                  style={{
                    fontSize: 14,
                    lineHeight: 19,
                    fontFamily: value === option.value ? fonts.semibold : fonts.regular,
                  }}
                >
                  {option.label}
                </Text>
                {!!option.description && (
                  <Text style={{ fontSize: 12.5, lineHeight: 17, color: c.muted }}>
                    {option.description}
                  </Text>
                )}
              </View>
            </Choice>
          ))}
        </ScrollView>
      </ModalFrame>
    </>
  );
}
