// Mock Data for Phase 1

export const mockProducts = [
  { id: '1', name: 'Milk', price: 2.5, stock: 45, category: 'Dairy' },
  { id: '2', name: 'Bread', price: 1.2, stock: 12, category: 'Bakery' },
  { id: '3', name: 'Eggs (dozen)', price: 3.5, stock: 8, category: 'Dairy' },
  { id: '4', name: 'Cheese', price: 5.0, stock: 2, category: 'Dairy' },
  { id: '5', name: 'Butter', price: 4.5, stock: 15, category: 'Dairy' },
  { id: '6', name: 'Yogurt', price: 1.8, stock: 30, category: 'Dairy' },
  { id: '7', name: 'Apples', price: 3.0, stock: 50, category: 'Produce' },
  { id: '8', name: 'Bananas', price: 2.0, stock: 65, category: 'Produce' },
  { id: '9', name: 'Tomatoes', price: 2.5, stock: 20, category: 'Produce' },
  { id: '10', name: 'Lettuce', price: 1.5, stock: 35, category: 'Produce' },
  { id: '11', name: 'Orange Juice', price: 4.0, stock: 25, category: 'Beverages' },
  { id: '12', name: 'Water Bottle', price: 1.0, stock: 100, category: 'Beverages' },
];

export const mockRecentPurchases = [
  { id: '1', supplier: 'Fresh Farms Co.', items: 50, total: 450, date: '2024-03-15' },
  { id: '2', supplier: 'Dairy Direct', items: 30, total: 280, date: '2024-03-14' },
  { id: '3', supplier: 'Beverage Distributor', items: 20, total: 180, date: '2024-03-13' },
];

export const mockSalesData = {
  todayTotal: 1250.5,
  thisWeekTotal: 8920.0,
  lowStockItems: [
    { id: '4', name: 'Cheese', stock: 2, threshold: 10 },
    { id: '2', name: 'Bread', stock: 12, threshold: 20 },
  ],
};

export const mockUsers = [
  { id: '1', name: 'John Owner', email: 'john@shop.com', role: 'admin' },
  { id: '2', name: 'Sarah Staff', email: 'sarah@shop.com', role: 'staff' },
  { id: '3', name: 'Mike Cashier', email: 'mike@shop.com', role: 'staff' },
];

export const mockShopDetails = {
  name: 'Demo Shop',
  address: '123 Main Street, Springfield',
  phone: '+1 (555) 123-4567',
  email: 'shop@demoshop.com',
  registeredDate: '2023-01-15',
};

export const onboardingSlides = [
  {
    id: '1',
    title: 'Manage Purchases',
    description: 'Track and organize all supplier purchases efficiently. Keep your inventory updated in real-time.',
    icon: 'package',
  },
  {
    id: '2',
    title: 'Stock Control',
    description: 'Monitor product quantities, set low stock alerts, and never run out of bestsellers.',
    icon: 'boxes',
  },
  {
    id: '3',
    title: 'Sales Reporting',
    description: 'Generate detailed sales reports and track your daily, weekly, and monthly performance.',
    icon: 'chart',
  },
];
