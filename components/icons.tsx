import React from 'react';
import type { ColorValue } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

interface IconProps {
  width?: number;
  height?: number;
  color?: ColorValue;
  strokeWidth?: number;
}

export const HomeIcon: React.FC<IconProps> = ({ width = 24, height = 24, color = '#3B82F6' }) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 9L12 2L21 9V20C21 20.5304 20.7893 21.0391 20.4142 21.4142C20.0391 21.7893 19.5304 22 19 22H5C4.46957 22 3.96086 21.7893 3.58579 21.4142C3.21071 21.0391 3 20.5304 3 20V9Z"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path d="M9 22V12H15V22" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const InventoryIcon: React.FC<IconProps> = ({ width = 24, height = 24, color = '#3B82F6' }) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="3" width="18" height="18" rx="2" stroke={color} strokeWidth={2} />
    <Line x1="9" y1="3" x2="9" y2="21" stroke={color} strokeWidth={2} />
    <Line x1="15" y1="3" x2="15" y2="21" stroke={color} strokeWidth={2} />
    <Line x1="3" y1="9" x2="21" y2="9" stroke={color} strokeWidth={2} />
    <Line x1="3" y1="15" x2="21" y2="15" stroke={color} strokeWidth={2} />
  </Svg>
);

export const SalesIcon: React.FC<IconProps> = ({ width = 24, height = 24, color = '#3B82F6' }) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Circle cx="9" cy="21" r="1" fill={color} />
    <Circle cx="20" cy="21" r="1" fill={color} />
    <Path d="M1 1H5L7.68 14.39C7.77144 14.8054 8.02191 15.165 8.37947 15.4181C8.73703 15.6712 9.17172 15.8066 9.613 15.8H19.613C20.0743 15.8066 20.509 15.6712 20.8665 15.4181C21.2241 15.165 21.4746 14.8054 21.566 14.39L23 6H6" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const AdminIcon: React.FC<IconProps> = ({ width = 24, height = 24, color = '#3B82F6' }) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="8" r="4" stroke={color} strokeWidth={2} />
    <Path d="M4 20C4 16.6863 7.58172 14 12 14C16.4183 14 20 16.6863 20 20" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

export const PackageIcon: React.FC<IconProps> = ({ width = 24, height = 24, color = '#3B82F6' }) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path d="M12 2L2 7V12.5C2 17.7 6.5 22 12 22C17.5 22 22 17.7 22 12.5V7L12 2Z" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M12 11C13.1046 11 14 10.1046 14 9C14 7.89543 13.1046 7 12 7C10.8954 7 10 7.89543 10 9C10 10.1046 10.8954 11 12 11Z" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

export const BoxesIcon: React.FC<IconProps> = ({ width = 24, height = 24, color = '#3B82F6' }) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Rect x="2" y="7" width="20" height="15" rx="2" stroke={color} strokeWidth={2} />
    <Path d="M12 7V2" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <Path d="M16 2L15 7" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <Path d="M8 2L9 7" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <Line x1="2" y1="13" x2="22" y2="13" stroke={color} strokeWidth={2} />
  </Svg>
);

export const ChartIcon: React.FC<IconProps> = ({ width = 24, height = 24, color = '#3B82F6' }) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="3" width="18" height="18" rx="2" stroke={color} strokeWidth={2} />
    <Path d="M7 12L10 9L14 13L17 10" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    <Circle cx="10" cy="9" r="1.5" fill={color} />
    <Circle cx="14" cy="13" r="1.5" fill={color} />
    <Circle cx="17" cy="10" r="1.5" fill={color} />
  </Svg>
);

export const PlusIcon: React.FC<IconProps> = ({ width = 24, height = 24, color = '#3B82F6' }) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Line x1="12" y1="5" x2="12" y2="19" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <Line x1="5" y1="12" x2="19" y2="12" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

export const SettingsIcon: React.FC<IconProps> = ({ width = 24, height = 24, color = '#3B82F6' }) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth={2} />
    <Path d="M12 1V4M12 20V23M23 12H20M4 12H1M20.485 3.515L18.364 5.636M5.636 18.364L3.515 20.485M20.485 20.485L18.364 18.364M5.636 5.636L3.515 3.515" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

export const UserIcon: React.FC<IconProps> = ({ width = 24, height = 24, color = '#3B82F6' }) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="8" r="4" stroke={color} strokeWidth={2} />
    <Path d="M4 20C4 16.6863 7.58172 14 12 14C16.4183 14 20 16.6863 20 20" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

export const ShoppingCartIcon: React.FC<IconProps> = ({ width = 24, height = 24, color = '#3B82F6' }) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Circle cx="9" cy="21" r="1" fill={color} />
    <Circle cx="20" cy="21" r="1" fill={color} />
    <Path d="M1 1H5L7.68 14.39C7.77144 14.8054 8.02191 15.165 8.37947 15.4181C8.73703 15.6712 9.17172 15.8066 9.613 15.8H19.613C20.0743 15.8066 20.509 15.6712 20.8665 15.4181C21.2241 15.165 21.4746 14.8054 21.566 14.39L23 6H6" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const CloseIcon: React.FC<IconProps> = ({ width = 24, height = 24, color = '#1F2937' }) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path d="M18 6L6 18M6 6L18 18" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

export const CheckIcon: React.FC<IconProps> = ({ width = 24, height = 24, color = '#10B981' }) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path d="M20 6L9 17L4 12" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const AlertIcon: React.FC<IconProps> = ({ width = 24, height = 24, color = '#F59E0B' }) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path d="M12 2L2 20H22L12 2Z" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M12 9V13" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <Circle cx="12" cy="17" r="1" fill={color} />
  </Svg>
);

export const LogoutIcon: React.FC<IconProps> = ({ width = 24, height = 24, color = '#3B82F6' }) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path d="M17 16L21 12M21 12L17 8M21 12H9M13 20H5C4.46957 20 3.96086 19.7893 3.58579 19.4142C3.21071 19.0391 3 18.5304 3 18V6C3 5.46957 3.21071 4.96086 3.58579 4.58579C3.96086 4.21071 4.46957 4 5 4H13" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const ArrowRightIcon: React.FC<IconProps> = ({ width = 24, height = 24, color = '#3B82F6' }) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path d="M5 12H19M19 12L12 5M19 12L12 19" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const ChevronRightIcon: React.FC<IconProps> = ({ width = 24, height = 24, color = '#6B7280' }) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path d="M9 6L15 12L9 18" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const TrashIcon: React.FC<IconProps> = ({ width = 24, height = 24, color = '#EF4444' }) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path d="M19 6L5 6M14 5L10 5M6 6L6 20C6 20.5304 6.21071 21.0391 6.58579 21.4142C6.96086 21.7893 7.46957 22 8 22L16 22C16.5304 22 17.0391 21.7893 17.4142 21.4142C17.7893 21.0391 18 20.5304 18 20L18 6M10 11V17M14 11V17" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const EditIcon: React.FC<IconProps> = ({ width = 24, height = 24, color = '#3B82F6' }) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path d="M11 4H4C3.46957 4 2.96086 4.21071 2.58579 4.58579C2.21071 4.96086 2 5.46957 2 6V20C2 20.5304 2.21071 21.0391 2.58579 21.4142C2.96086 21.7893 3.46957 22 4 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V13" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M17.378 2.84144C17.7531 2.46636 18.2618 2.25553 18.7924 2.25553C19.323 2.25553 19.8317 2.46636 20.2068 2.84144C20.5819 3.21652 20.7927 3.72516 20.7927 4.25574C20.7927 4.78633 20.5819 5.29497 20.2068 5.67005L11 14.8771V18H14.1229L23.3299 8.79293" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const SearchIcon: React.FC<IconProps> = ({ width = 24, height = 24, color = '#6B7280' }) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Circle cx="11" cy="11" r="8" stroke={color} strokeWidth={2} />
    <Path d="M21 21L16.65 16.65" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const BarcodeIcon: React.FC<IconProps> = ({ width = 24, height = 24, color = '#6B7280' }) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path d="M3 3H7V7H3V3Z" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M17 3H21V7H17V3Z" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M3 17H7V21H3V17Z" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M17 17H21V21H17V17Z" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    <Line x1="12" y1="3" x2="12" y2="9" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <Line x1="12" y1="15" x2="12" y2="21" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <Line x1="3" y1="12" x2="9" y2="12" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <Line x1="15" y1="12" x2="21" y2="12" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);
