export const MOCK_USERS = [
    { username: 'admin', password: '1234', name: 'Administrador Demo', role: 'ADMIN' },
    { username: 'cajero', password: '111', name: 'Caja 1', role: 'USUARIO' }
];

export const MOCK_PRODUCTS = [
    { id: 1, name: 'Resma Papel Carta', price: 4500, stock: 50 },
    { id: 2, name: 'Lápiz Pasta Bic Azul', price: 300, stock: 200 },
    { id: 3, name: 'Cuaderno Universitario 100hj', price: 1200, stock: 120 },
    { id: 4, name: 'Impresión B/N', price: 100, stock: 9999 },
    { id: 5, name: 'Impresión Color', price: 300, stock: 9999 },
    { id: 6, name: 'Corchetera Metálica', price: 3500, stock: 15 },
    { id: 7, name: 'Destacador Amarillo', price: 800, stock: 45 },
    { id: 8, name: 'Tijeras Escolares', price: 900, stock: 30 },
];

export const authService = {
    login: async (username, password) => {
        return new Promise((resolve, reject) => {
            setTimeout(() => {
                const user = MOCK_USERS.find(u => u.username === username && u.password === password);
                if (user) {
                    const { password, ...userWithoutPass } = user;
                    resolve(userWithoutPass);
                } else {
                    reject(new Error('Credenciales inválidas'));
                }
            }, 800); // Simulate network latency
        });
    }
};

export const ventaService = {
    procesarVenta: async (cartItems, total, userId) => {
        return new Promise((resolve) => {
            setTimeout(() => {
                // Here we would typically save to DB. For mock, just return a success payload.
                const orden = {
                    id: Math.floor(Math.random() * 10000),
                    fecha: new Date().toISOString(),
                    total: total,
                    creadaPor: userId,
                    items: cartItems.map(item => ({
                        productoId: item.product.id,
                        cantidad: item.quantity,
                        precioUnitario: item.product.price,
                        subtotal: item.product.price * item.quantity
                    }))
                };
                resolve({ success: true, orden });
            }, 1000); // Simulate network latency
        });
    }
};
