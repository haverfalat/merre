import { Check, Loader2, type LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, type PressableProps } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { feedback } from '~/lib/feedback';
import { controls, fonts, motion, radii, stroke, useTheme } from '~/lib/theme';
import { useDensity } from './Density';
import { SpinView } from './Motion';
import { Text } from './Text';

export interface ButtonProps extends PressableProps {
  icon?: LucideIcon;
  iconSize?: number;
  label: string;
  selected?: boolean;
  size?: 'regular' | 'small' | 'icon';
  variant?: 'surface' | 'ghost' | 'text' | 'primary' | 'destructive';
  textColor?: string;
  loading?: boolean;
}

export function Button({
  icon: Icon,
  iconSize,
  label,
  selected,
  size = 'regular',
  variant = 'surface',
  style,
  onPress,
  onPressIn,
  onPressOut,
  textColor,
  loading,
  accessibilityState,
  ...props
}: ButtonProps) {
  const c = useTheme();
  const compact = useDensity() === 'compact';
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const target = compact ? controls.compact : controls.target;
  const filled = variant === 'primary' || variant === 'destructive';
  const color =
    textColor ||
    (variant === 'destructive'
      ? c.danger
      : filled
        ? c.onAccent
        : selected
          ? c.brand
          : variant === 'text'
            ? c.text
            : c.secondary);
  const transparent = variant === 'ghost' || variant === 'text';
  const disabled = !!(props.disabled || loading);
  const resolvedIconSize = iconSize ?? (compact ? controls.iconSmall : controls.icon);

  const animatedScale = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  const SpinnerIcon = Icon ?? Loader2;

  return (
    <Pressable
      accessibilityRole="button"
      aria-pressed={selected}
      aria-selected={selected}
      aria-expanded={accessibilityState?.expanded}
      aria-busy={loading || accessibilityState?.busy}
      accessibilityLabel={label}
      {...props}
      disabled={disabled}
      accessibilityState={{
        ...accessibilityState,
        selected: selected ?? accessibilityState?.selected,
        disabled,
        busy: loading || accessibilityState?.busy,
      }}
      onPressIn={(event) => {
        if (!reduced && !disabled) scale.set(withSpring(0.955, motion.springSnappy));
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        if (!reduced) scale.set(withSpring(1, motion.springSnappy));
        onPressOut?.(event);
      }}
      onPress={(event) => {
        feedback();
        onPress?.(event);
      }}
      style={(state) => [
        styles.button,
        {
          minHeight: target,
          minWidth: target,
          paddingVertical: compact ? 4 : 8,
          paddingHorizontal: compact ? 9 : 13,
          ...(size === 'icon'
            ? { width: target, height: target, paddingHorizontal: 0 }
            : {}),
          borderWidth: variant === 'surface' ? stroke.separator : 0,
          borderColor: selected ? c.brand : c.border,
          backgroundColor: transparent
            ? selected
              ? c.brandMuted
              : state.pressed
                ? c.raised
                : 'transparent'
            : variant === 'primary'
              ? c.primary
              : variant === 'destructive'
                ? c.dangerMuted
                : selected
                  ? c.brandMuted
                  : state.pressed
                    ? c.raised
                    : c.surface,
          opacity: disabled && !loading ? 0.42 : 1,
        },
        typeof style === 'function' ? style(state) : style,
      ]}
    >
      <Animated.View
        style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: size === 'icon' ? 0 : compact ? 5 : 7,
            flexShrink: 1,
          },
          animatedScale,
        ]}
      >
        {loading ? (
          <SpinView spinning>
            <SpinnerIcon size={resolvedIconSize} strokeWidth={stroke.icon} color={color} />
          </SpinView>
        ) : (
          Icon && <Icon size={resolvedIconSize} strokeWidth={stroke.icon} color={color} />
        )}
        {size !== 'icon' && (
          <Text
            style={{
              fontSize: compact || size === 'small' ? 13 : 14,
              lineHeight: 19,
              includeFontPadding: false,
              textAlign: 'center',
              flexShrink: 1,
              fontFamily: fonts.semibold,
              letterSpacing: -0.1,
              color,
            }}
          >
            {label}
          </Text>
        )}
        {selected !== undefined && size !== 'icon' && (
          <Check size={14} color={color} style={{ opacity: selected ? 1 : 0 }} />
        )}
      </Animated.View>
      {selected && size === 'icon' && (
        <Check size={10} strokeWidth={2.5} color={color} style={{ position: 'absolute', bottom: 3, right: 3 }} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minWidth: 44,
    paddingVertical: 8,
    borderRadius: radii.control,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
});
