
 // Mock de los modelos
jest.mock('../../models/cart', () => ({
  create: jest.fn(),
  findByPk: jest.fn()
}));

jest.mock('../../models/cartItem', () => ({
  findOne: jest.fn(),
  findAll: jest.fn(),
  create: jest.fn(),
  findByPk: jest.fn()
}));

jest.mock('../../models/product', () => ({
  findByPk: jest.fn()
}));

const CartService = require('../../services/cartService');
const Cart = require('../../models/cart');
const CartItem = require('../../models/cartItem');
const Product = require('../../models/product');

describe('CartService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createCart', () => {

    it('Caso 11: Crear un carrito para un usuario - válida', async () => {

      const mockCart = { id: 1, userId: 5 };

      Cart.create.mockResolvedValue(mockCart);

      const resultado = await CartService.createCart(5);

      //Verificamos que se creó el carrito para el usuario correcto
      expect(Cart.create).toHaveBeenCalledWith({ userId: 5 });
      expect(Cart.create).toHaveBeenCalledTimes(1);
      //Verificamos que se devolvió el carrito creado
      expect(resultado).toEqual(mockCart);
    });

    it('Caso 12: Error durante la creación del carrito - inválida', async () => {

      Cart.create.mockRejectedValue(new Error('Error creating cart'));

      const resultado = CartService.createCart(5);

      //Verificamos que se muestra el error esperado
      await expect(resultado).rejects.toThrow('Error creating cart');
      expect(Cart.create).toHaveBeenCalledWith({ userId: 5 });
    });

  });

  describe('addItemToCart', () => {

    it('Caso 1: Agregar 2 unidades con inventario de 10 - válida', async () => {

      const mockProduct = { id: 1, inventory: 10, price: 100 };

      const mockCartItem = { cartId: 1, productId: 1, quantity: 2 };

      Product.findByPk.mockResolvedValue(mockProduct);

      CartItem.findOne.mockResolvedValue(null);

      CartItem.create.mockResolvedValue(mockCartItem);

      const resultado = await CartService.addItemToCart(1, 1, 2);

      //Verificamos que se buscó el producto correcto
      expect(Product.findByPk).toHaveBeenCalledWith(1);
      //Verificamos que se agregaron las 2 unidades
      expect(CartItem.create).toHaveBeenCalledWith({
        cartId: 1,
        productId: 1,
        quantity: 2
      });
      //Verificamos que se devolvió el producto agregado
      expect(resultado).toEqual(mockCartItem);
    });

    it('Caso 2: Rechazar 15 unidades con inventario de 10 - inválida', async () => {

      Product.findByPk.mockResolvedValue({ id: 1, inventory: 10, price: 100 });

      const resultado = CartService.addItemToCart(1, 1, 15);

      //Verificamos que se muestra el error esperado
      await expect(resultado).rejects.toThrow('Not enough inventory available');
      //Verificamos que no se agregó ningún artículo
      expect(CartItem.create).not.toHaveBeenCalled();
    });

    it('Caso 3: Rechazar producto inexistente 999 - inválida', async () => {

      Product.findByPk.mockResolvedValue(null);
      //Intentamos agregar el producto 999 al carrito
      const resultado = CartService.addItemToCart(1, 999, 2);

      //Verificamos que se muestra el error esperado
      await expect(resultado).rejects.toThrow('Product not found');
      //Verificamos que no se agregó ningún artículo
      expect(CartItem.create).not.toHaveBeenCalled();
    });

    it('Caso 4: Agregar 3 unidades a un producto que ya tiene 2 en el carrito - válida', async () => {

      Product.findByPk.mockResolvedValue({ id: 1, inventory: 10, price: 100 });

      const mockItem = {
        cartId: 1,
        productId: 1,
        quantity: 2,
        save: jest.fn().mockResolvedValue()
      };
      //Simulamos que el producto ya está en el carrito
      CartItem.findOne.mockResolvedValue(mockItem);

      const resultado = await CartService.addItemToCart(1, 1, 3);

      //Verificamos que la cantidad aumentó de 2 a 5
      expect(resultado.quantity).toBe(5);
      //Verificamos que se guardó el cambio
      expect(mockItem.save).toHaveBeenCalledTimes(1);
      //Verificamos que no se creó otro artículo
      expect(CartItem.create).not.toHaveBeenCalled();
    });

    it('Caso 5: Rechazar 3 unidades más cuando ya hay 8 y el inventario es 10 - inválida', async () => {

      Product.findByPk.mockResolvedValue({ id: 1, inventory: 10, price: 100 });

      const mockItem = {
        cartId: 1,
        productId: 1,
        quantity: 8,
        save: jest.fn().mockResolvedValue()
      };

      CartItem.findOne.mockResolvedValue(mockItem);

      const resultado = CartService.addItemToCart(1, 1, 3);

      //Verificamos que se muestra el error esperado
      await expect(resultado).rejects.toThrow('Not enough inventory available');
      //Verificamos que la cantidad no cambió y no se guardó
      expect(mockItem.quantity).toBe(8);
      expect(mockItem.save).not.toHaveBeenCalled();
      expect(CartItem.create).not.toHaveBeenCalled();
    });

    it('Caso 13: Agregar exactamente las 10 unidades disponibles - válida', async () => {

      Product.findByPk.mockResolvedValue({ id: 1, inventory: 10, price: 100 });

      CartItem.findOne.mockResolvedValue(null);

      const mockCartItem = { cartId: 2, productId: 1, quantity: 10 };

      CartItem.create.mockResolvedValue(mockCartItem);

      const resultado = await CartService.addItemToCart(2, 1, 10);

      //Verificamos que se buscó el artículo correcto
      expect(CartItem.findOne).toHaveBeenCalledWith({
        where: { cartId: 2, productId: 1 }
      });
      //Verificamos que se permite usar todo el inventario
      expect(CartItem.create).toHaveBeenCalledWith(mockCartItem);
      expect(resultado).toEqual(mockCartItem);
    });

    it('Caso 14: Agregar una unidad de un producto sin inventario - inválida', async () => {

      Product.findByPk.mockResolvedValue({ id: 1, inventory: 0, price: 100 });

      const resultado = CartService.addItemToCart(1, 1, 1);

      //Verificamos que se muestra el error esperado
      await expect(resultado).rejects.toThrow('Not enough inventory available');
      //Verificamos que no se agregó ningún artículo
      expect(CartItem.findOne).not.toHaveBeenCalled();
      expect(CartItem.create).not.toHaveBeenCalled();
    });

    it('Caso 15: Agregar 2 unidades cuando ya hay 8 y el inventario es 10 - válida', async () => {

      Product.findByPk.mockResolvedValue({ id: 1, inventory: 10, price: 100 });

      const mockItem = {
        cartId: 1,
        productId: 1,
        quantity: 8,
        save: jest.fn().mockResolvedValue()
      };

      CartItem.findOne.mockResolvedValue(mockItem);

      const resultado = await CartService.addItemToCart(1, 1, 2);

      //Verificamos que se alcanzó el inventario disponible
      expect(resultado.quantity).toBe(10);
      expect(resultado).toBe(mockItem);
      //Verificamos que se guardó el cambio
      expect(mockItem.save).toHaveBeenCalledTimes(1);
      expect(CartItem.create).not.toHaveBeenCalled();
    });

  });

  describe('getCartItems', () => {

    it('Caso 6: Calcular subtotal e impuesto del carrito - válida', async () => {

      Cart.findByPk.mockResolvedValue({ id: 1 });

      const mockItem = {
        id: 1,
        cartId: 1,
        productId: 1,
        quantity: 2,
        Product: { price: 100, taxRate: 0.07 },
        toJSON: () => ({
          id: 1,
          cartId: 1,
          productId: 1,
          quantity: 2
        })
      };

      CartItem.findAll.mockResolvedValue([mockItem]);

      const resultado = await CartService.getCartItems(1);

      //Verificamos el subtotal
      expect(resultado.summary.subtotal).toBe(200);
      //Verificamos el impuesto
      expect(resultado.summary.totalTax).toBeCloseTo(14, 2);
      //Verificamos el total
      expect(resultado.summary.total).toBeCloseTo(214, 2);
      //Verificamos que el carrito contiene un producto
      expect(resultado.items).toHaveLength(1);
    });

    it('Caso 7: Rechazar consulta con ID de carrito no numérico - inválida', async () => {

      const resultado = CartService.getCartItems('abc');

      //Verificamos que se muestra el error esperado
      await expect(resultado).rejects.toThrow('Cart ID should be a number');
      //Verificamos que no se buscó ningún carrito
      expect(Cart.findByPk).not.toHaveBeenCalled();
      //Verificamos que no se consultaron artículos
      expect(CartItem.findAll).not.toHaveBeenCalled();
    });

    it('Caso 16: Consultar un carrito inexistente - inválida', async () => {

      Cart.findByPk.mockResolvedValue(null);

      const resultado = await CartService.getCartItems(999);

      //Verificamos que se buscó el carrito correcto
      expect(Cart.findByPk).toHaveBeenCalledWith(999);
      //Verificamos que el resultado es nulo
      expect(resultado).toBeNull();
      //Verificamos que no se consultaron artículos
      expect(CartItem.findAll).not.toHaveBeenCalled();
    });

    it('Caso 17: Consultar un carrito vacío - válida', async () => {

      Cart.findByPk.mockResolvedValue({ id: 1 });

      CartItem.findAll.mockResolvedValue([]);

      const resultado = await CartService.getCartItems(1);

      //Verificamos que se consultaron los artículos del carrito
      expect(CartItem.findAll).toHaveBeenCalledWith({
        where: { cartId: 1 },
        include: Product
      });
      //Verificamos que el carrito está vacío
      expect(resultado.items).toEqual([]);
      //Verificamos que todos los totales son cero
      expect(resultado.summary.subtotal).toBe(0);
      expect(resultado.summary.totalTax).toBe(0);
      expect(resultado.summary.total).toBe(0);
    });

    it('Caso 18: Calcular totales de varios productos con diferentes impuestos - válida', async () => {

      Cart.findByPk.mockResolvedValue({ id: 1 });

      const mockItem1 = {
        id: 1,
        cartId: 1,
        productId: 1,
        quantity: 2,
        Product: { price: 100, taxRate: 0.07 },
        toJSON: () => ({
          id: 1,
          cartId: 1,
          productId: 1,
          quantity: 2
        })
      };

      const mockItem2 = {
        id: 2,
        cartId: 1,
        productId: 2,
        quantity: 3,
        Product: { price: 50, taxRate: 0.10 },
        toJSON: () => ({
          id: 2,
          cartId: 1,
          productId: 2,
          quantity: 3
        })
      };

      CartItem.findAll.mockResolvedValue([mockItem1, mockItem2]);

      const resultado = await CartService.getCartItems(1);

      //Verificamos que el carrito contiene dos productos
      expect(resultado.items).toHaveLength(2);

      //Verificamos los valores del primer producto
      expect(resultado.items[0]).toEqual({
        id: 1,
        cartId: 1,
        productId: 1,
        quantity: 2,
        itemSubtotal: 200,
        itemTax: expect.any(Number)
      });
      expect(resultado.items[0].itemTax).toBeCloseTo(14, 2);

      //Verificamos los valores del segundo producto
      expect(resultado.items[1]).toEqual({
        id: 2,
        cartId: 1,
        productId: 2,
        quantity: 3,
        itemSubtotal: 150,
        itemTax: expect.any(Number)
      });
      expect(resultado.items[1].itemTax).toBeCloseTo(15, 2);

      //Verificamos los totales del carrito
      expect(resultado.summary.subtotal).toBe(350);
      expect(resultado.summary.totalTax).toBeCloseTo(29, 2);
      expect(resultado.summary.total).toBeCloseTo(379, 2);
    });

    it('Caso 19: Calcular el total de un producto sin impuesto - válida', async () => {

      Cart.findByPk.mockResolvedValue({ id: 1 });

      const mockItem = {
        id: 1,
        cartId: 1,
        productId: 1,
        quantity: 3,
        Product: { price: 50, taxRate: 0 },
        toJSON: () => ({
          id: 1,
          cartId: 1,
          productId: 1,
          quantity: 3
        })
      };

      CartItem.findAll.mockResolvedValue([mockItem]);

      const resultado = await CartService.getCartItems(1);

      //Verificamos los valores del producto
      expect(resultado.items).toHaveLength(1);
      expect(resultado.items[0].itemSubtotal).toBe(150);
      expect(resultado.items[0].itemTax).toBe(0);
      //Verificamos que el total es igual al subtotal
      expect(resultado.summary.subtotal).toBe(150);
      expect(resultado.summary.totalTax).toBe(0);
      expect(resultado.summary.total).toBe(150);
    });

  });

  describe('updateCartItem', () => {

    it('Caso 8: Actualizar cantidad a 5 con inventario de 10 - válida', async () => {

      const mockItem = {
        id: 1,
        quantity: 2,
        Product: { inventory: 10 },
        save: jest.fn().mockResolvedValue()
      };

      CartItem.findByPk.mockResolvedValue(mockItem);
      //Cambiamos la cantidad de 2 a 5
      const resultado = await CartService.updateCartItem(1, 5);

      //Verificamos que la cantidad cambió a 5
      expect(resultado.quantity).toBe(5);
      //Verificamos que se guardó el cambio
      expect(mockItem.save).toHaveBeenCalledTimes(1);
    });

    it('Caso 9: Rechazar actualizar a 15 unidades con inventario de 10 - inválida', async () => {

      const mockItem = {
        id: 1,
        quantity: 2,
        Product: { inventory: 10 },
        save: jest.fn().mockResolvedValue()
      };

      CartItem.findByPk.mockResolvedValue(mockItem);

      const resultado = CartService.updateCartItem(1, 15);

      //Verificamos que se muestra el error esperado
      await expect(resultado).rejects.toThrow('Not enough inventory available');
      //Verificamos que la cantidad no cambió
      expect(mockItem.quantity).toBe(2);
      //Verificamos que no se guardó el cambio
      expect(mockItem.save).not.toHaveBeenCalled();
    });

    it('Caso 20: Actualizar cantidad a 10 con inventario de 10 - válida', async () => {

      const mockItem = {
        id: 1,
        quantity: 2,
        Product: { inventory: 10 },
        save: jest.fn().mockResolvedValue()
      };

      CartItem.findByPk.mockResolvedValue(mockItem);

      const resultado = await CartService.updateCartItem(1, 10);

      //Verificamos que se buscó el artículo correcto
      expect(CartItem.findByPk).toHaveBeenCalledWith(1, {
        include: Product
      });
      //Verificamos que se permite usar todo el inventario
      expect(resultado.quantity).toBe(10);
      expect(resultado).toBe(mockItem);
      expect(mockItem.save).toHaveBeenCalledTimes(1);
    });

    it('Caso 21: Actualizar un artículo inexistente - inválida', async () => {

      CartItem.findByPk.mockResolvedValue(null);

      const resultado = CartService.updateCartItem(999, 5);

      //Verificamos que se muestra el error esperado
      await expect(resultado).rejects.toThrow('Item not found');
      //Verificamos que se buscó el artículo correcto
      expect(CartItem.findByPk).toHaveBeenCalledWith(999, {
        include: Product
      });
    });

    it('Caso 22: Reducir la cantidad de 5 a 1 unidad - válida', async () => {

      const mockItem = {
        id: 1,
        quantity: 5,
        Product: { inventory: 10 },
        save: jest.fn().mockResolvedValue()
      };

      CartItem.findByPk.mockResolvedValue(mockItem);

      const resultado = await CartService.updateCartItem(1, 1);

      //Verificamos que la cantidad se redujo a una unidad
      expect(resultado.quantity).toBe(1);
      expect(resultado).toBe(mockItem);
      //Verificamos que se guardó el cambio
      expect(mockItem.save).toHaveBeenCalledTimes(1);
    });

  });

  describe('removeCartItem', () => {

    it('Caso 10: Eliminar artículo existente del carrito - válida', async () => {

      const mockItem = {
        id: 1,
        quantity: 2,
        destroy: jest.fn().mockResolvedValue()
      };

      CartItem.findByPk.mockResolvedValue(mockItem);

      await CartService.removeCartItem(1);

      //Verificamos que se buscó el producto correcto
      expect(CartItem.findByPk).toHaveBeenCalledWith(1);
      //Verificamos que se ejecutó la eliminación
      expect(mockItem.destroy).toHaveBeenCalled();
    });

    it('Caso 23: Eliminar un artículo inexistente - inválida', async () => {

      CartItem.findByPk.mockResolvedValue(null);

      const resultado = CartService.removeCartItem(999);

      //Verificamos que se muestra el error esperado
      await expect(resultado).rejects.toThrow('Item not found');
      //Verificamos que se buscó el artículo correcto
      expect(CartItem.findByPk).toHaveBeenCalledWith(999);
      expect(CartItem.findByPk).toHaveBeenCalledTimes(1);
    });

  });

});
