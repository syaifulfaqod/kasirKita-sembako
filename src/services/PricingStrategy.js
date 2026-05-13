export const PricingStrategy = {
    normal: (product) => product.price,
    reseller: (product) => product.resellerPrice || product.price,
    // Easy to add new mode without changing UI
    vip: (product) => product.price * 0.9 
};

export const getActivePrice = (product, mode) => {
    const strategy = PricingStrategy[mode] || PricingStrategy['normal'];
    return strategy(product);
};
