jest.mock('../../models/product', () => ({
    findAll: jest.fn()
}));

jest.mock('../../models/category', () => ({}));

const ProductService = require('../../services/productService');
const Product = require('../../models/product');
const Category = require('../../models/category');
const { Op } = require('sequelize');

describe('ProductService - Pruebas de propiedades', () => {

    beforeEach(() => {
        jest.clearAllMocks();
    });

    //Generamos 100 combinaciones de datos
    const casos = Array.from({ length: 100 }, (_, i) => ({
        categorias: [i + 1, i + 2, i + 3],
        orden: i % 2 === 0 ? 'ASC' : 'DESC',
        limite: (i % 10) + 1,
        desplazamiento: i
    }));

    it.each(casos)('Consultar productos con datos generados %#', async (caso) => {

        Product.findAll.mockResolvedValue([]);

        //Preparamos los datos de entrada
        const resultado = await ProductService.getProductsByCategories(
            caso.categorias.join(','),
            {
                sort: `price,${caso.orden}`,
                limit: String(caso.limite),
                offset: String(caso.desplazamiento)
            }
        );

        //Verificamos que se consultaron los datos correctos
        expect(Product.findAll).toHaveBeenCalledWith({
            where: {
                categoryId: {
                    [Op.in]: caso.categorias
                }
            },
            include: Category,
            order: [['price', caso.orden]],
            limit: caso.limite,
            offset: caso.desplazamiento
        });

        //Verificamos que se realizó una sola consulta
        expect(Product.findAll).toHaveBeenCalledTimes(1);

        //Verificamos el resultado devuelto
        expect(resultado).toEqual([]);
    });
});