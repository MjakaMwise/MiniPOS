# ShopManager - Phase 1 UI/UX Prototype

## 📋 Project Overview

ShopManager is a retail management application built with React Native and Expo. **Phase 1** focuses on the User Interface and navigation using static mock data, with no backend integration yet.

## ✅ Completed Features

### 1. **Onboarding Walkthrough**
- 3-slide interactive tutorial explaining core features
- SVG icons for all illustrations
- Slide indicators and navigation
- "Get Started" button transitions to authentication

### 2. **Authentication (UI Only)**
- **Login Screen**: Email and password fields
- **Sign Up Screen**: Shop name, email, password, and confirmation
- Form validation (ensures fields are filled)
- Mock authentication (bypasses real backend)
- Distinguishes between first-time users and returning users

### 3. **Main Application Navigation**
- Bottom Tab Navigator with 4 main sections:
  - **Home** - Dashboard with summaries
  - **Inventory** - Product management
  - **Sales** - Point of Sale system
  - **Admin** - Settings and configuration

### 4. **Home Screen**
- Shop name display
- Total sales summary (today & this week)
- Low stock alerts with visual warnings
- Recent purchases list from suppliers
- Minimalist card-based design

### 5. **Inventory Screen**
- Product list with: Name, Category, Price, Stock Level
- Color-coded stock indicators (red for low stock)
- Floating Action Button (FAB) to add new products
- "Add Product" modal form (UI only - no persistence)
- Product details in a beautiful card layout

### 6. **Sales Screen (Point of Sale)**
- Product grid for quick item selection
- Shopping cart on the right side
- Real-time cart total calculations
- Quantity adjustment buttons for each item
- Subtotal, Tax (10%), and Total calculations
- "Checkout" button that displays a receipt modal
- Receipt shows items, amounts, and thank you message

### 7. **Admin Screen**
- **Manage Users**: View team members with roles (Admin/Staff)
- **Shop Details**: Display shop information (name, address, phone, email)
- **Language Selector**: Switch between English, Spanish, and French
- **Logout**: Return to login screen
- Settings organized in a clean menu format

### 8. **Internationalization (i18n)**
- Full language support for 3 languages:
  - English ✓
  - Spanish ✓
  - French ✓
- Easy to extend with more languages
- All UI text is translatable

## 🏗️ Project Structure

```
MiniMartPOS/
├── app/
│   ├── _layout.tsx               # Root navigation (handles auth flow)
│   ├── onboarding.tsx            # Onboarding tutorial screens
│   ├── auth/
│   │   ├── login.tsx             # Login screen
│   │   └── signup.tsx            # Sign up screen
│   └── (main)/                   # Main app with bottom tabs
│       ├── _layout.tsx           # Tab navigation
│       ├── home.tsx              # Home/Dashboard screen
│       ├── inventory.tsx         # Inventory management screen
│       ├── sales.tsx             # Point of Sale screen
│       └── admin.tsx             # Settings/Admin screen
├── components/
│   ├── icons.tsx                 # SVG icon components
│   ├── ui.tsx                    # Reusable UI components (Button, Card, TextInput, etc.)
│   ├── themed-view.tsx           # Theme-aware view wrapper
│   └── themed-text.tsx           # Theme-aware text wrapper
├── constants/
│   ├── mockData.ts               # Static mock data (products, users, sales)
│   ├── i18n.ts                   # Translation strings and language functions
│   ├── designSystem.ts           # Color palette, shadows, design tokens
│   └── theme.ts                  # Theme configuration
├── context/
│   └── AppContext.tsx            # Global app state management
├── hooks/
│   └── use-color-scheme.ts       # Color scheme detection
└── package.json                  # Dependencies
```

## 🎨 Design System

### Color Palette
- **Primary**: Blue (#3B82F6)
- **Success**: Green (#10B981)
- **Warning**: Amber (#F59E0B)
- **Error**: Red (#EF4444)
- **Neutrals**: White, Grays (50-900), Black

### Typography
- Headlines: Sizes 28-32px, Weight 700 (Bold)
- Titles: Size 20px, Weight 700
- Body Text: Size 14-16px, Weight 400-600
- Small Text: Size 12px, Weight 400-600

### Components
- **Button**: Primary, Secondary, Danger variants in Small, Medium, Large sizes
- **Card**: White background with subtle shadows
- **Badge**: Colored labels for status/categories
- **TextInput**: Clean bordered fields with labels
- **Header**: Standard page header components

## 🔧 Technologies Used

- **Framework**: React Native + Expo
- **Routing**: Expo Router v6
- **Navigation**: React Navigation v7 (Bottom Tabs)
- **Icons**: Custom SVG components (react-native-svg)
- **Styling**: React Native StyleSheet
- **State Management**: Context API
- **Type Safety**: TypeScript
- **Code Quality**: ESLint + Prettier

## 🚀 Getting Started

### Installation

```bash
# Install dependencies
npm install

# Start the app
npm run start
```

### Running on Different Platforms

```bash
# iOS
npm run ios

# Android
npm run android

# Web
npm run web
```

### Development Tips

1. **Testing the Authentication Flow**:
   - On first launch, you'll see the onboarding slides
   - Click "Get Started" to go to the login screen
   - Enter any email and password to test login
   - Or click "Sign up" to create an account with a shop name

2. **Testing i18n**:
   - Go to Admin tab → Language
   - Switch between English, Spanish, and French
   - All UI text updates instantly

3. **Testing Sales Screen**:
   - Add items by clicking on product cards
   - Adjust quantities with +/- buttons
   - Remove items with the trash icon
   - View totals (Subtotal, Tax, Total)
   - Click "Checkout" to see the receipt

4. **Mock Data**:
   - All data is in `constants/mockData.ts`
   - Easy to modify for testing
   - No backend required for Phase 1

## 📝 Key Files

| File | Purpose |
|------|---------|
| `app/_layout.tsx` | Root layout - handles onboarding → auth → main app flow |
| `context/AppContext.tsx` | Global state: auth, language, cart management |
| `constants/mockData.ts` | Static data for products, users, sales, etc. |
| `constants/i18n.ts` | Translation strings and language functions |
| `components/ui.tsx` | Reusable UI components (Button, Card, TextInput, Badge) |
| `components/icons.tsx` | 20+ SVG icon components |

## 🎯 Next Steps (Phase 2)

- Backend API integration
- Real authentication with JWT
- Database for products, users, and transactions
- Push notifications
- Offline support
- Payment gateway integration
- Advanced reporting and analytics

## 📊 Mock Data Available

- **Products**: 12 sample items with prices and stock levels
- **Users**: 3 team members (1 Admin, 2 Staff)
- **Recent Purchases**: 3 sample supplier purchases
- **Sales Data**: Today's and this week's totals
- **Shop Details**: Sample shop information
- **Onboarding Slides**: 3 tutorial slides

## 🐛 Testing & Debugging

```bash
# Run linting
npm run lint

# View errors and warnings
npm run lint -- --fix  # Auto-fix issues
```

## 📱 Supported Devices

- iPhone (iOS 13+)
- Android (API 24+)
- Web browsers
- Tablet support enabled

## 📄 License

This project is built as a prototype for retail management.

---

**Status**: ✅ Phase 1 Complete - Ready for UI/UX validation and Phase 2 development!
