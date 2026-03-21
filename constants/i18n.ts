// i18n Mock - Simple translation object

export type Language = 'en' | 'es' | 'fr';

export const translations = {
  en: {
    // Navigation
    home: 'Home',
    inventory: 'Inventory',
    sales: 'Sales',
    admin: 'Admin',

    // Onboarding
    managePurchases: 'Manage Purchases',
    managePurchasesDesc: 'Track and organize all supplier purchases efficiently. Keep your inventory updated in real-time.',
    stockControl: 'Stock Control',
    stockControlDesc: 'Monitor product quantities, set low stock alerts, and never run out of bestsellers.',
    salesReporting: 'Sales Reporting',
    salesReportingDesc: 'Generate detailed sales reports and track your daily, weekly, and monthly performance.',
    getStarted: 'Get Started',
    skip: 'Skip',

    // Auth
    login: 'Login',
    signup: 'Sign Up',
    email: 'Email',
    password: 'Password',
    confirmPassword: 'Confirm Password',
    dontHaveAccount: "Don't have an account?",
    alreadyHaveAccount: 'Already have an account?',
    signUpHere: 'Sign up here',
    loginHere: 'Login here',

    // Home
    dashboard: 'Dashboard',
    totalSalesToday: 'Total Sales Today',
    lowStockAlerts: 'Low Stock Alerts',
    recentPurchases: 'Recent Purchases',
    noAlerts: 'No low stock items',

    // Inventory
    products: 'Products',
    addProduct: 'Add Product',
    productName: 'Product Name',
    price: 'Price',
    stock: 'Stock',
    category: 'Category',
    cancel: 'Cancel',
    save: 'Save',

    // Sales
    pointOfSale: 'Point of Sale',
    cart: 'Cart',
    emptyCart: 'Cart is empty',
    subtotal: 'Subtotal',
    tax: 'Tax',
    total: 'Total',
    checkout: 'Checkout',
    receipt: 'Receipt',
    items: 'Items',

    // Admin
    settings: 'Settings',
    manageUsers: 'Manage Users',
    shopDetails: 'Shop Details',
    language: 'Language',
    adminRole: 'Admin',
    staff: 'Staff',
    address: 'Address',
    phone: 'Phone',
    shopName: 'Shop Name',
    logout: 'Logout',

    // Common
    loading: 'Loading...',
    error: 'Error',
    success: 'Success',
    welcome: 'Welcome to ShopManager',
  },

  es: {
    // Navegación
    home: 'Inicio',
    inventory: 'Inventario',
    sales: 'Ventas',
    admin: 'Administración',

    // Onboarding
    managePurchases: 'Gestionar Compras',
    managePurchasesDesc: 'Registra y organiza todas tus compras a proveedores de manera eficiente.',
    stockControl: 'Control de Stock',
    stockControlDesc: 'Monitorea cantidades de productos y establece alertas de bajo stock.',
    salesReporting: 'Reportes de Ventas',
    salesReportingDesc: 'Genera reportes detallados y realiza un seguimiento de tu desempeño.',
    getStarted: 'Comenzar',
    skip: 'Saltar',

    // Autenticación
    login: 'Iniciar Sesión',
    signup: 'Registrarse',
    email: 'Correo Electrónico',
    password: 'Contraseña',
    confirmPassword: 'Confirmar Contraseña',
    dontHaveAccount: '¿No tienes una cuenta?',
    alreadyHaveAccount: '¿Ya tienes una cuenta?',
    signUpHere: 'Regístrate aquí',
    loginHere: 'Inicia sesión aquí',

    // Home
    dashboard: 'Panel de Control',
    totalSalesToday: 'Ventas Totales Hoy',
    lowStockAlerts: 'Alertas de Bajo Stock',
    recentPurchases: 'Compras Recientes',
    noAlerts: 'Sin artículos de bajo stock',

    // Inventario
    products: 'Productos',
    addProduct: 'Añadir Producto',
    productName: 'Nombre del Producto',
    price: 'Precio',
    stock: 'Stock',
    category: 'Categoría',
    cancel: 'Cancelar',
    save: 'Guardar',

    // Ventas
    pointOfSale: 'Punto de Venta',
    cart: 'Carrito',
    emptyCart: 'El carrito está vacío',
    subtotal: 'Subtotal',
    tax: 'Impuesto',
    total: 'Total',
    checkout: 'Pagar',
    receipt: 'Recibo',
    items: 'Artículos',

    // Administración
    settings: 'Configuración',
    manageUsers: 'Gestionar Usuarios',
    shopDetails: 'Detalles de la Tienda',
    language: 'Idioma',
    adminRole: 'Administrador',
    staff: 'Personal',
    address: 'Dirección',
    phone: 'Teléfono',
    shopName: 'Nombre de la Tienda',
    logout: 'Cerrar Sesión',

    // Común
    loading: 'Cargando...',
    error: 'Error',
    success: 'Éxito',
    welcome: 'Bienvenido a ShopManager',
  },

  fr: {
    // Navigation
    home: 'Accueil',
    inventory: 'Inventaire',
    sales: 'Ventes',
    admin: 'Administration',

    // Onboarding
    managePurchases: 'Gérer les Achats',
    managePurchasesDesc: 'Suivez et organisez efficacement tous vos achats auprès des fournisseurs.',
    stockControl: 'Contrôle des Stock',
    stockControlDesc: 'Surveillez les quantités de produits et définissez des alertes de stock faible.',
    salesReporting: 'Rapports de Ventes',
    salesReportingDesc: 'Générez des rapports détaillés et suivez vos performances quotidiennes.',
    getStarted: 'Commencer',
    skip: 'Passer',

    // Authentification
    login: 'Connexion',
    signup: 'Inscription',
    email: 'Email',
    password: 'Mot de passe',
    confirmPassword: 'Confirmer le mot de passe',
    dontHaveAccount: "Pas de compte?",
    alreadyHaveAccount: 'Vous avez déjà un compte?',
    signUpHere: 'Inscrivez-vous ici',
    loginHere: 'Connectez-vous ici',

    // Accueil
    dashboard: 'Tableau de Bord',
    totalSalesToday: 'Ventes Totales Aujourd\'hui',
    lowStockAlerts: 'Alertes de Stock Faible',
    recentPurchases: 'Achats Récents',
    noAlerts: 'Pas d\'articles en stock faible',

    // Inventaire
    products: 'Produits',
    addProduct: 'Ajouter un Produit',
    productName: 'Nom du Produit',
    price: 'Prix',
    stock: 'Stock',
    category: 'Catégorie',
    cancel: 'Annuler',
    save: 'Enregistrer',

    // Ventes
    pointOfSale: 'Point de Vente',
    cart: 'Panier',
    emptyCart: 'Le panier est vide',
    subtotal: 'Sous-total',
    tax: 'Taxe',
    total: 'Total',
    checkout: 'Passer la Commande',
    receipt: 'Reçu',
    items: 'Articles',

    // Administration
    settings: 'Paramètres',
    manageUsers: 'Gérer les Utilisateurs',
    shopDetails: 'Détails du Magasin',
    language: 'Langue',
    adminRole: 'Administrateur',
    staff: 'Personnel',
    address: 'Adresse',
    phone: 'Téléphone',
    shopName: 'Nom du Magasin',
    logout: 'Déconnexion',

    // Commun
    loading: 'Chargement...',
    error: 'Erreur',
    success: 'Succès',
    welcome: 'Bienvenue sur ShopManager',
  },
};

export function getTranslation(key: keyof typeof translations.en, language: Language): string {
  return translations[language][key] || translations.en[key];
}
