import { View, type StyleProp, type ViewStyle } from 'react-native';
import { stroke, type, useTheme } from '~/lib/theme';
import { Text } from './Text';

interface TableColumn {
  key: string;
  label: string;
  accessibilityLabel?: string;
  width?: number;
  align?: 'left' | 'center' | 'right';
}

export function TableHeader({
  columns,
  style,
  size = 'regular',
}: {
  columns: TableColumn[];
  style?: StyleProp<ViewStyle>;
  size?: 'regular' | 'compact';
}) {
  const c = useTheme();
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          paddingHorizontal: 12,
          paddingVertical: size === 'compact' ? 6 : 8,
          backgroundColor: c.surface,
          borderBottomWidth: stroke.separator,
          borderColor: c.border,
        },
        style,
      ]}
    >
      {columns.map((column) => (
        <Text
          key={column.key}
          accessibilityLabel={column.accessibilityLabel}
          style={{
            flex: column.width ? undefined : 1,
            width: column.width,
            textAlign: column.align,
            ...type.micro,
            fontSize: 10.5,
            color: c.muted,
          }}
        >
          {column.label}
        </Text>
      ))}
    </View>
  );
}
