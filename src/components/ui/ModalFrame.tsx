import { useTranslation } from '@/hooks/useTranslation';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Modal,
  Pressable,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, { Easing, FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { useViewport } from '~/hooks/useViewport';
import { elevation, radii, useTheme } from '~/lib/theme';
import { Card } from './Card';

export function Backdrop({
  onPress,
  color = '#00000088',
  label,
}: {
  onPress: () => void;
  color?: string;
  label?: string;
}) {
  const { t } = useTranslation();
  return (
    <Pressable
      accessible={false}
      focusable={false}
      accessibilityLabel={label || t('close')}
      onPress={onPress}
      style={{ position: 'absolute', inset: 0, backgroundColor: color }}
    />
  );
}

interface ModalPanelProps {
  onClose: () => void;
  children: ReactNode;
  maxWidth?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  presentation?: 'dialog' | 'task';
}

function ModalPanel({
  onClose,
  children,
  maxWidth = 480,
  style,
  testID,
  presentation = 'dialog',
}: ModalPanelProps) {
  const { width, height, insets } = useViewport();
  const c = useTheme();
  const task = presentation === 'task';
  const full = task && width < 768;
  const card = (
    <Card
      testID={testID}
      accessibilityViewIsModal
      {...(Platform.OS === 'web' ? ({ className: 'merre-modal-enter' } as object) : {})}
      style={[
        {
          width: full ? '100%' : Math.min(width - 24, task ? 680 : maxWidth),
          ...(task
            ? {
                flex: 1,
                minHeight: 0,
                maxHeight: full
                  ? undefined
                  : Math.min(800, height - insets.top - insets.bottom - 24),
              }
            : {}),
          ...(!task
            ? { maxHeight: Math.round((height - insets.top - insets.bottom - 24) * 0.88) }
            : {}),
          flexShrink: 1,
          borderRadius: full ? 0 : radii.sheet,
          borderWidth: full ? 0 : 1,
          boxShadow: full ? 'none' : elevation.panel,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      {children}
    </Card>
  );

  // Android's native dialog already resizes for the keyboard. Give the
  // content one bounded layout without a second height adjustment or fade.
  const PanelRoot = Platform.OS === 'android' ? View : KeyboardAvoidingView;
  return (
    <PanelRoot
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: insets.top + (full ? 0 : 12),
        paddingBottom: insets.bottom + (full ? 0 : 12),
        paddingHorizontal: full ? 0 : 12,
        backgroundColor: full ? c.card : 'transparent',
      }}
    >
      {!full && <Backdrop onPress={onClose} />}
      {Platform.OS !== 'ios' ? (
        card
      ) : (
        <Animated.View
          pointerEvents="box-none"
          entering={FadeInDown.duration(220)
            .easing(Easing.bezier(0.16, 1, 0.3, 1))
            .withInitialValues({ opacity: 0, translateY: 12 })
            .reduceMotion(ReduceMotion.System)}
          style={{ width: '100%', flex: 1, alignItems: 'center', justifyContent: 'center' }}
        >
          {card}
        </Animated.View>
      )}
    </PanelRoot>
  );
}

export function ModalFrame({
  visible,
  onClose,
  children,
  ...props
}: ModalPanelProps & { visible: boolean }) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType={Platform.OS === 'android' ? 'none' : 'fade'}
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <ModalPanel onClose={onClose} {...props}>
        {children}
      </ModalPanel>
    </Modal>
  );
}
