import AsyncStorage from '@react-native-async-storage/async-storage';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { Dispatch, SetStateAction, useEffect, useMemo, useRef, useState } from 'react';
import { tabNavigatorScreenOptions } from './src/styles/navigationStyles';
import { productsStyles } from './src/styles/productsStyles';
import { salesStyles } from './src/styles/salesStyles';
import {
  Alert,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  SectionList,
  StatusBar,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

const { historyStyles } = require('./src/styles/historyStyles');

type Category = 'Amabeads' | 'Hilos';
type FilterCategory = 'Todos' | Category;

type Product = {
  id: string;
  name: string;
  price: number;
  quantity: number;
  imageUri: string;
  category: Category;
};

type ProductSection = {
  title: Category;
  data: Product[];
};

type SaleRecord = {
  id: string;
  productId: string;
  productName: string;
  category: Category;
  quantity: number;
  unitPrice: number;
  total: number;
  soldAt: string;
  imageUri?: string;
};

type ProductsScreenProps = {
  products: Product[];
  setProducts: Dispatch<SetStateAction<Product[]>>;
};

type SalesScreenProps = {
  products: Product[];
  setProducts: Dispatch<SetStateAction<Product[]>>;
  setSales: Dispatch<SetStateAction<SaleRecord[]>>;
};

type HistoryScreenProps = {
  sales: SaleRecord[];
  products?: Product[];
};

type RootTabParamList = {
  Productos: undefined;
  Ventas: undefined;
  Historial: undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();
const PRODUCTS_STORAGE_KEY = 'inventory_products_v1';
const SALES_STORAGE_KEY = 'inventory_sales_v1';

const billOptions = [
  { value: 100000, image: require('./src/img/100000.jpg') },
  { value: 50000, image: require('./src/img/50000.png') },
  { value: 20000, image: require('./src/img/20000.png') },
  { value: 10000, image: require('./src/img/10000.jpg') },
  { value: 5000, image: require('./src/img/5000.png') },
  { value: 1000, image: require('./src/img/1000.png') },
];

const coinOptions = [
  { value: 1000, image: require('./src/img/moneda1000.jpg') },
  { value: 500, image: require('./src/img/moneda500.jpg') },
  { value: 200, image: require('./src/img/moneda200.jpg') },
  { value: 100, image: require('./src/img/moneda100.jpg') },
];

function ProductsScreen({ products, setProducts }: ProductsScreenProps) {
  const styles = productsStyles;
  const [filter, setFilter] = useState<FilterCategory>('Todos');
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState(0);
  const [category, setCategory] = useState<Category>('Amabeads');
  const [imageUri, setImageUri] = useState('');
  const [pendingCameraImageUri, setPendingCameraImageUri] = useState('');
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [isProductModalVisible, setIsProductModalVisible] = useState(false);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
    };
  }, []);

  const filteredProducts = useMemo(() => {
    if (filter === 'Todos') {
      return products;
    }

    return products.filter((product) => product.category === filter);
  }, [filter, products]);

  const sections = useMemo<ProductSection[]>(() => {
    const amabeads = filteredProducts.filter((product) => product.category === 'Amabeads');
    const hilos = filteredProducts.filter((product) => product.category === 'Hilos');

    const result: ProductSection[] = [];
    if (amabeads.length > 0) {
      result.push({ title: 'Amabeads', data: amabeads });
    }
    if (hilos.length > 0) {
      result.push({ title: 'Hilos', data: hilos });
    }

    return result;
  }, [filteredProducts]);

  const resetForm = () => {
    setName('');
    setPrice('');
    setQuantity(0);
    setCategory('Amabeads');
    setImageUri('');
    setPendingCameraImageUri('');
    setEditingProductId(null);
  };

  const openAddProductModal = () => {
    resetForm();
    setIsProductModalVisible(true);
  };

  const closeProductModal = () => {
    setIsProductModalVisible(false);
    resetForm();
  };

  const pickImage = async () => {
    if (Platform.OS !== 'web') {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert('Permiso necesario', 'Necesitas dar permiso para seleccionar una imagen.');
        return;
      }
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
      allowsEditing: true,
      aspect: [1, 1],
    });

    if (!result.canceled && result.assets.length > 0) {
      setImageUri(result.assets[0].uri);
      setPendingCameraImageUri('');
    }
  };

  const takePhoto = async () => {
    if (Platform.OS !== 'web') {
      const permission = await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        Alert.alert('Permiso necesario', 'Necesitas dar permiso para usar la camara.');
        return;
      }
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.7,
      allowsEditing: true,
      aspect: [1, 1],
    });

    if (!result.canceled && result.assets.length > 0) {
      setPendingCameraImageUri(result.assets[0].uri);
    }
  };

  const confirmCameraPhoto = () => {
    if (!pendingCameraImageUri) {
      return;
    }

    setImageUri(pendingCameraImageUri);
    setPendingCameraImageUri('');
  };

  const showProductRegisteredMessage = () => {
    setShowSuccessMessage(true);

    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }

    toastTimeoutRef.current = setTimeout(() => {
      setShowSuccessMessage(false);
      toastTimeoutRef.current = null;
    }, 3000);
  };

  const saveProduct = () => {
    const parsedPrice = Number(price);
    const parsedQuantity = quantity;

    if (!name.trim()) {
      Alert.alert('Dato faltante', 'El nombre del producto es obligatorio.');
      return;
    }

    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      Alert.alert('Dato invalido', 'El precio debe ser un numero valido mayor o igual a cero.');
      return;
    }

    if (!Number.isInteger(parsedQuantity) || parsedQuantity < 0) {
      Alert.alert('Dato invalido', 'La cantidad debe ser un numero entero mayor o igual a cero.');
      return;
    }

    if (editingProductId) {
      setProducts((current) =>
        current.map((product) =>
          product.id === editingProductId
            ? {
                ...product,
                name: name.trim(),
                price: parsedPrice,
                quantity: parsedQuantity,
                category,
                imageUri,
              }
            : product,
        ),
      );
      Alert.alert('Producto actualizado', 'La informacion del producto fue modificada.');
    } else {
      const newProduct: Product = {
        id: String(Date.now()),
        name: name.trim(),
        price: parsedPrice,
        quantity: parsedQuantity,
        category,
        imageUri,
      };

      setProducts((current) => [newProduct, ...current]);
      showProductRegisteredMessage();
    }

    closeProductModal();
  };

  const selectProductToEdit = (product: Product) => {
    setEditingProductId(product.id);
    setName(product.name);
    setPrice(String(product.price));
    setQuantity(product.quantity);
    setCategory(product.category);
    setImageUri(product.imageUri);
    setIsProductModalVisible(true);
  };

  const increaseQuantity = () => {
    setQuantity((current) => current + 1);
  };

  const decreaseQuantity = () => {
    setQuantity((current) => (current > 0 ? current - 1 : 0));
  };

  const deleteProduct = (id: string) => {
    Alert.alert('Eliminar producto', '¿Quieres eliminar este producto?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          setProducts((current) => current.filter((product) => product.id !== id));
          if (editingProductId === id) {
            resetForm();
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.screen}>
      {showSuccessMessage ? (
        <View style={styles.successToast}>
          <Text style={styles.successArrow}>↗</Text>
          <Text style={styles.successText}>Su producto ha sido registrado</Text>
        </View>
      ) : null}

      <SectionList
        sections={sections}
        keyExtractor={(item: Product) => item.id}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.headerContainer}>
            <View style={styles.headerTopRow}>
              <Text style={styles.title}>Inventario</Text>
              <Pressable onPress={openAddProductModal} style={styles.addProductButton}>
                <Text style={styles.addProductButtonText}>Agregar producto</Text>
              </Pressable>
            </View>
            <Text style={styles.subtitle}>Agrega, edita y elimina productos por categoria.</Text>

            <View style={styles.filtersRow}>
              {(['Todos', 'Amabeads', 'Hilos'] as const).map((option) => {
                const isActive = filter === option;
                return (
                  <Pressable
                    key={option}
                    onPress={() => setFilter(option)}
                    style={[styles.filterChip, isActive && styles.filterChipActive]}
                  >
                    <Text style={[styles.filterChipText, isActive && styles.filterChipTextActive]}>
                      {option}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

          </View>
        }
        renderSectionHeader={({ section }: { section: ProductSection }) => (
          <View style={styles.sectionHeaderWrap}>
            <Text style={styles.sectionHeaderText}>{section.title}</Text>
          </View>
        )}
        renderItem={(info: any) => {
          const item = info.item as Product;

          return (
          <Pressable onPress={() => selectProductToEdit(item)} style={styles.productCard}>
            <View style={styles.productTopRow}>
              {item.imageUri ? (
                <Image source={{ uri: item.imageUri }} style={styles.productImage} />
              ) : (
                <View style={styles.productImagePlaceholder}>
                  <Text style={styles.productImagePlaceholderText}>Sin imagen</Text>
                </View>
              )}

              <View style={styles.productInfo}>
                <Text style={styles.productName}>{item.name}</Text>
                <Text style={styles.productMeta}>Precio: ${item.price.toFixed(2)}</Text>
                <Text style={styles.productMeta}>Cantidad: {item.quantity}</Text>
              </View>
            </View>

            <View style={styles.productActionsRow}>
              <Text style={styles.editHint}>Toca para editar</Text>
              <Pressable onPress={() => deleteProduct(item.id)} style={styles.deleteButton}>
                <Text style={styles.deleteButtonText}>Eliminar</Text>
              </Pressable>
            </View>
          </Pressable>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyText}>No hay productos en esta categoria.</Text>
          </View>
        }
      />

      <Modal
        visible={isProductModalVisible}
        animationType="fade"
        transparent
        onRequestClose={closeProductModal}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.formTitle}>{editingProductId ? 'Editar producto' : 'Agregar producto'}</Text>

            <View style={styles.categoryRow}>
              {(['Amabeads', 'Hilos'] as const).map((option) => {
                const isActive = category === option;
                return (
                  <Pressable
                    key={option}
                    onPress={() => setCategory(option)}
                    style={[styles.categoryChip, isActive && styles.categoryChipActive]}
                  >
                    <Text style={[styles.categoryChipText, isActive && styles.categoryChipTextActive]}>
                      {option}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Nombre del producto"
              style={styles.input}
            />

            <TextInput
              value={price}
              onChangeText={setPrice}
              placeholder="Precio"
              keyboardType="decimal-pad"
              style={styles.input}
            />

            <View style={styles.quantityControlWrap}>
              <Text style={styles.quantityLabel}>Cantidad</Text>
              <View style={styles.quantityControlRow}>
                <Pressable onPress={decreaseQuantity} style={styles.qtyButton}>
                  <Text style={styles.qtyButtonText}>-</Text>
                </Pressable>

                <View style={styles.qtyValueWrap}>
                  <Text style={styles.qtyValueText}>{quantity}</Text>
                </View>

                <Pressable onPress={increaseQuantity} style={styles.qtyButton}>
                  <Text style={styles.qtyButtonText}>+</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.imageActionsRow}>
              <Pressable onPress={pickImage} style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>
                  {imageUri ? 'Cambiar imagen' : 'Seleccionar imagen'}
                </Text>
              </Pressable>

              <Pressable onPress={takePhoto} style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>Tomar foto</Text>
              </Pressable>

              {imageUri ? (
                <Pressable onPress={() => setImageUri('')} style={styles.ghostButton}>
                  <Text style={styles.ghostButtonText}>Quitar</Text>
                </Pressable>
              ) : null}
            </View>

            {pendingCameraImageUri ? (
              <>
                <Image source={{ uri: pendingCameraImageUri }} style={styles.previewImage} />
                <View style={styles.photoDecisionRow}>
                  <Pressable onPress={takePhoto} style={styles.photoRetakeButton}>
                    <Text style={styles.photoRetakeButtonText}>✖ Volver a tomar</Text>
                  </Pressable>
                  <Pressable onPress={confirmCameraPhoto} style={styles.photoConfirmButton}>
                    <Text style={styles.photoConfirmButtonText}>✔ Usar foto</Text>
                  </Pressable>
                </View>
              </>
            ) : imageUri ? (
              <Image source={{ uri: imageUri }} style={styles.previewImage} />
            ) : null}

            <View style={styles.formActionsRow}>
              <Pressable onPress={saveProduct} style={styles.primaryButton}>
                <Text style={styles.primaryButtonText}>
                  {editingProductId ? 'Guardar cambios' : 'Agregar producto'}
                </Text>
              </Pressable>

              <Pressable onPress={closeProductModal} style={styles.ghostButtonWide}>
                <Text style={styles.ghostButtonText}>Cancelar</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function SalesScreen({ products, setProducts, setSales }: SalesScreenProps) {
  const styles = salesStyles;
  const [expandedCategory, setExpandedCategory] = useState<Category | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [cartItems, setCartItems] = useState<Array<{ productId: string; quantity: number }>>([]);
  const [isPaymentModalVisible, setIsPaymentModalVisible] = useState(false);
  const [receivedAmount, setReceivedAmount] = useState(0);

  const productsByExpandedCategory = useMemo(
    () =>
      expandedCategory
        ? products.filter((product) => product.category === expandedCategory)
        : [],
    [products, expandedCategory],
  );

  const cartProductMap = useMemo(() => {
    const map = new Map<string, number>();
    cartItems.forEach((item) => {
      map.set(item.productId, item.quantity);
    });
    return map;
  }, [cartItems]);

  const cartDetails = useMemo(() => {
    return cartItems
      .map((item) => {
        const product = products.find((p) => p.id === item.productId);
        if (!product) {
          return null;
        }

        return {
          product,
          quantity: item.quantity,
          lineTotal: product.price * item.quantity,
        };
      })
      .filter((item): item is { product: Product; quantity: number; lineTotal: number } => !!item);
  }, [cartItems, products]);

  const orderTotal = useMemo(
    () => cartDetails.reduce((sum, item) => sum + item.lineTotal, 0),
    [cartDetails],
  );

  const changeAmount = receivedAmount - orderTotal;

  const formatCop = (value: number) =>
    new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 }).format(Math.round(value));

  useEffect(() => {
    if (!selectedProductId) {
      return;
    }

    const stillExists = products.some((product) => product.id === selectedProductId);
    if (!stillExists) {
      setSelectedProductId(null);
    }
  }, [products, selectedProductId]);

  const toggleCategory = (category: Category) => {
    setExpandedCategory((current) => (current === category ? null : category));
  };

  const addProductToCart = (product: Product) => {
    if (product.quantity <= 0) {
      Alert.alert('Sin stock', 'Este producto no tiene unidades disponibles en inventario.');
      return;
    }

    setSelectedProductId(product.id);
    setCartItems((current) => {
      const existing = current.find((item) => item.productId === product.id);
      if (existing) {
        return current;
      }

      return [...current, { productId: product.id, quantity: 1 }];
    });
  };

  const updateCartQuantity = (productId: string, desiredQuantity: number) => {
    setCartItems((current) => {
      const product = products.find((p) => p.id === productId);
      if (!product) {
        return current.filter((item) => item.productId !== productId);
      }

      if (desiredQuantity <= 0) {
        return current.filter((item) => item.productId !== productId);
      }

      const safeQuantity = Math.min(desiredQuantity, product.quantity);

      return current.map((item) =>
        item.productId === productId ? { ...item, quantity: safeQuantity } : item,
      );
    });
  };

  const finalizeSale = () => {
    if (cartDetails.length === 0) {
      Alert.alert('Pedido vacio', 'Selecciona al menos un producto para registrar la venta.');
      return;
    }

    for (const item of cartDetails) {
      if (item.quantity > item.product.quantity) {
        Alert.alert(
          'Stock insuficiente',
          `No hay suficiente stock para ${item.product.name}. Disponibles: ${item.product.quantity}.`,
        );
        return;
      }
    }

    setProducts((current) =>
      current.map((product) =>
        cartProductMap.has(product.id)
          ? {
              ...product,
              quantity: product.quantity - (cartProductMap.get(product.id) ?? 0),
            }
          : product,
      ),
    );

    const soldAt = new Date().toISOString();
    const newSales: SaleRecord[] = cartDetails.map((item, index) => ({
      id: `${Date.now()}_${index}`,
      productId: item.product.id,
      productName: item.product.name,
      category: item.product.category,
      imageUri: item.product.imageUri,
      quantity: item.quantity,
      unitPrice: item.product.price,
      total: item.lineTotal,
      soldAt,
    }));

    setSales((current) => [...newSales, ...current]);
    setCartItems([]);
    setSelectedProductId(null);
    setReceivedAmount(0);
    setIsPaymentModalVisible(false);
    Alert.alert('Venta registrada', 'La venta fue guardada y el inventario fue actualizado.');
  };

  const openPaymentModal = () => {
    if (cartDetails.length === 0) {
      Alert.alert('Pedido vacio', 'Selecciona productos para poder cobrar la venta.');
      return;
    }

    setReceivedAmount(0);
    setIsPaymentModalVisible(true);
  };

  const addMoney = (amount: number) => {
    setReceivedAmount((current) => current + amount);
  };

  const clearReceivedAmount = () => {
    setReceivedAmount(0);
  };

  const confirmPaymentAndSale = () => {
    if (receivedAmount < orderTotal) {
      Alert.alert('Dinero insuficiente', 'El dinero recibido no cubre el total del pedido.');
      return;
    }

    finalizeSale();
  };

  return (
    <SafeAreaView style={styles.salesScreen}>
      <ScrollView contentContainerStyle={styles.salesContent}>
        <Text style={styles.salesTitle}>Ventas</Text>
        <Text style={styles.salesSubtitle}>Registra ventas y descuenta unidades del inventario.</Text>

        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Categorias</Text>

          <View style={styles.salesCategoryRow}>
            {(['Amabeads', 'Hilos'] as const).map((option) => {
              const isActive = expandedCategory === option;
              return (
                <Pressable
                  key={option}
                  onPress={() => toggleCategory(option)}
                  style={[styles.salesCategoryChip, isActive && styles.salesCategoryChipActive]}
                >
                  <Text style={[styles.salesCategoryText, isActive && styles.salesCategoryTextActive]}>
                    {option}
                  </Text>
                  <Text
                    style={[styles.salesCategoryArrow, isActive && styles.salesCategoryArrowActive]}
                  >
                    {isActive ? '▴' : '▾'}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {expandedCategory ? (
            <Text style={styles.formTitleSecond}>Productos de {expandedCategory}</Text>
          ) : (
            <Text style={styles.helperText}>Selecciona una categoria para ver sus productos.</Text>
          )}

          <View style={styles.productsGridWrap}>
            {expandedCategory && productsByExpandedCategory.length === 0 ? (
              <View style={styles.emptyWrap}>
                <Text style={styles.emptyText}>No hay productos en esta categoria.</Text>
              </View>
            ) : expandedCategory ? (
              productsByExpandedCategory.map((product) => {
                const isActive = selectedProductId === product.id;
                const inCartQuantity = cartProductMap.get(product.id) ?? 0;
                return (
                  <Pressable
                    key={product.id}
                    onPress={() => addProductToCart(product)}
                    style={[styles.productGridCard, isActive && styles.productGridCardActive]}
                  >
                    {product.imageUri ? (
                      <Image source={{ uri: product.imageUri }} style={styles.gridProductImage} />
                    ) : (
                      <View style={styles.gridImagePlaceholder}>
                        <Text style={styles.gridImagePlaceholderText}>Sin imagen</Text>
                      </View>
                    )}

                    <View style={styles.gridProductInfo}>
                      <Text numberOfLines={2} style={styles.gridProductName}>{product.name}</Text>
                      <Text style={styles.gridProductPrice}>${product.price.toFixed(2)}</Text>
                      <Text style={styles.gridProductStock}>Stock: {product.quantity}</Text>
                      {inCartQuantity > 0 ? (
                        <Text style={styles.inCartBadge}>En pedido: {inCartQuantity}</Text>
                      ) : null}
                    </View>
                  </Pressable>
                );
              })
            ) : null}
          </View>

          <Text style={styles.formTitleSecond}>Detalle del pedido</Text>

          {cartDetails.length > 0 ? (
            <View style={styles.orderListWrap}>
              {cartDetails.map((item) => (
                <View key={item.product.id} style={styles.orderDetailCard}>
                  {item.product.imageUri ? (
                    <Image source={{ uri: item.product.imageUri }} style={styles.orderImage} />
                  ) : (
                    <View style={styles.orderImagePlaceholder}>
                      <Text style={styles.gridImagePlaceholderText}>Sin imagen</Text>
                    </View>
                  )}

                  <View style={styles.orderInfoCenter}>
                    <Text numberOfLines={2} style={styles.orderProductName}>{item.product.name}</Text>
                    <Text style={styles.orderStockText}>Disponibles: {item.product.quantity}</Text>

                    <View style={styles.orderQtyRow}>
                      <Pressable
                        onPress={() => updateCartQuantity(item.product.id, item.quantity - 1)}
                        style={styles.orderQtyBtn}
                      >
                        <Text style={styles.orderQtyBtnText}>-</Text>
                      </Pressable>

                      <Text style={styles.orderQtyText}>{item.quantity}</Text>

                      <Pressable
                        onPress={() => updateCartQuantity(item.product.id, item.quantity + 1)}
                        style={[
                          styles.orderQtyBtn,
                          item.quantity >= item.product.quantity && styles.orderQtyBtnDisabled,
                        ]}
                        disabled={item.quantity >= item.product.quantity}
                      >
                        <Text style={styles.orderQtyBtnText}>+</Text>
                      </Pressable>
                    </View>
                  </View>

                  <View style={styles.orderPriceWrap}>
                    <Text style={styles.orderPriceLabel}>Precio</Text>
                    <Text style={styles.orderPriceValue}>${item.lineTotal.toFixed(2)}</Text>
                  </View>
                </View>
              ))}

              <View style={styles.orderTotalRow}>
                <Text style={styles.orderTotalLabel}>Total del pedido</Text>
                <Text style={styles.orderTotalValue}>${orderTotal.toFixed(2)}</Text>
              </View>
            </View>
          ) : (
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyText}>Selecciona un producto para crear el pedido.</Text>
            </View>
          )}

          <Pressable
            onPress={openPaymentModal}
            style={[styles.primaryButton, cartDetails.length === 0 && styles.disabledButton]}
            disabled={cartDetails.length === 0}
          >
            <Text style={styles.primaryButtonText}>Ingresar dinero</Text>
          </Pressable>
        </View>
      </ScrollView>

      <Modal
        visible={isPaymentModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsPaymentModalVisible(false)}
      >
        <View style={styles.paymentBackdrop}>
          <View style={styles.paymentCard}>
            <Text style={styles.paymentTitle}>💰 Ingresar dinero</Text>

            <ScrollView
              style={styles.paymentScroll}
              contentContainerStyle={styles.paymentScrollContent}
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.moneySectionTitle}>BILLETES</Text>
              <View style={styles.moneyGrid}>
                {billOptions.map((option) => (
                  <Pressable
                    key={option.value}
                    onPress={() => addMoney(option.value)}
                    style={styles.moneyItem}
                  >
                    <Image source={option.image} style={styles.moneyImage} resizeMode="cover" />
                  </Pressable>
                ))}
              </View>

              <Text style={styles.moneySectionTitle}>MONEDAS</Text>
              <View style={styles.moneyGridCoins}>
                {coinOptions.map((option) => (
                  <Pressable
                    key={option.value}
                    onPress={() => addMoney(option.value)}
                    style={styles.coinItem}
                  >
                    <Image source={option.image} style={styles.coinImage} resizeMode="cover" />
                    <Text style={styles.moneyValue}>${formatCop(option.value)}</Text>
                  </Pressable>
                ))}
              </View>

              <View style={styles.clearFilterRow}>
                <Pressable
                  onPress={clearReceivedAmount}
                  style={[styles.clearFilterButton, receivedAmount <= 0 && styles.disabledButton]}
                  disabled={receivedAmount <= 0}
                >
                  <Text style={styles.clearFilterText}>Limpiar</Text>
                </Pressable>
              </View>
            </ScrollView>

            <View style={styles.paymentSummaryBlock}>
              <View style={styles.paymentSummaryRow}>
                <Text style={styles.paymentSummaryLabel}>Total venta</Text>
                <Text style={styles.paymentSummaryValue}>${formatCop(orderTotal)}</Text>
              </View>
              <View style={styles.paymentSummaryRow}>
                <Text style={styles.paymentSummaryLabel}>Recibido</Text>
                <Text style={styles.paymentSummaryValue}>${formatCop(receivedAmount)}</Text>
              </View>
              <View style={[styles.paymentSummaryRow, styles.paymentSummaryRowBorderTop]}>
                <Text style={styles.paymentSummaryLabel}>Cambio</Text>
                {changeAmount >= 0 ? (
                  <Text style={styles.paymentSummaryChangePositive}>${formatCop(changeAmount)}</Text>
                ) : (
                  <Text style={styles.paymentSummaryChangeNegative}>
                    Faltan ${formatCop(Math.abs(changeAmount))}
                  </Text>
                )}
              </View>
            </View>

            <View style={styles.paymentActionsRow}>
              <Pressable
                onPress={() => setIsPaymentModalVisible(false)}
                style={styles.paymentSecondaryButton}
              >
                <Text style={styles.paymentSecondaryButtonText}>✏️ Seguir editando</Text>
              </Pressable>

              <Pressable
                onPress={confirmPaymentAndSale}
                style={[
                  styles.paymentPrimaryButton,
                  receivedAmount < orderTotal && styles.paymentPrimaryButtonDisabled,
                ]}
                disabled={receivedAmount < orderTotal}
              >
                <Text style={styles.paymentPrimaryButtonText}>
                  {receivedAmount < orderTotal ? 'Selecciona billetes' : 'Confirmar venta'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function getTodayDateInput() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDateLong(inputDate: string) {
  const [yearRaw, monthRaw, dayRaw] = inputDate.split('-');
  const year = Number(yearRaw);
  const month = Number(monthRaw);
  const day = Number(dayRaw);
  if (!year || !month || !day) {
    return inputDate;
  }

  const date = new Date(year, month - 1, day);
  const monthName = date.toLocaleDateString('es-ES', { month: 'long' });
  return `${day} de ${monthName} de ${year}`;
}

function isSaleInDate(saleDateIso: string, inputDate: string) {
  const saleDate = new Date(saleDateIso);
  const [yearRaw, monthRaw, dayRaw] = inputDate.split('-');
  const year = Number(yearRaw);
  const month = Number(monthRaw);
  const day = Number(dayRaw);
  if (!year || !month || !day) {
    return false;
  }

  return (
    saleDate.getFullYear() === year &&
    saleDate.getMonth() + 1 === month &&
    saleDate.getDate() === day
  );
}

function HistoryScreen({ sales, products = [] }: HistoryScreenProps) {
  const styles = historyStyles;
  const [dateFilter, setDateFilter] = useState(getTodayDateInput());
  const [isCalendarVisible, setIsCalendarVisible] = useState(false);
  const [expandedSaleId, setExpandedSaleId] = useState<string | null>(null);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date>(new Date());

  const filteredSales = useMemo(
    () => sales.filter((sale) => isSaleInDate(sale.soldAt, dateFilter)),
    [sales, dateFilter],
  );

  const groupedSales = useMemo(() => {
    const productMap = new Map(products.map((product) => [product.id, product]));
    const groups = new Map<
      string,
      {
        id: string;
        soldAt: string;
        items: Array<{
          id: string;
          imageUri: string;
          productName: string;
          quantity: number;
          lineTotal: number;
        }>;
        total: number;
        units: number;
      }
    >();

    filteredSales.forEach((sale) => {
      const key = sale.soldAt;
      const existing = groups.get(key);
      const imageUri = sale.imageUri || productMap.get(sale.productId)?.imageUri || '';

      if (!existing) {
        groups.set(key, {
          id: key,
          soldAt: sale.soldAt,
          items: [
            {
              id: sale.id,
              imageUri,
              productName: sale.productName,
              quantity: sale.quantity,
              lineTotal: sale.total,
            },
          ],
          total: sale.total,
          units: sale.quantity,
        });
        return;
      }

      existing.items.push({
        id: sale.id,
        imageUri,
        productName: sale.productName,
        quantity: sale.quantity,
        lineTotal: sale.total,
      });
      existing.total += sale.total;
      existing.units += sale.quantity;
    });

    return Array.from(groups.values()).sort(
      (a, b) => new Date(b.soldAt).getTime() - new Date(a.soldAt).getTime(),
    );
  }, [filteredSales, products]);

  const salesCount = groupedSales.length;
  const soldProductsCount = groupedSales.reduce((acc, sale) => acc + sale.units, 0);
  const totalSold = groupedSales.reduce((acc, sale) => acc + sale.total, 0);

  const refreshHistory = () => {
    setLastUpdatedAt(new Date());
  };

  useEffect(() => {
    setLastUpdatedAt(new Date());
  }, [sales]);

  useEffect(() => {
    if (!expandedSaleId) {
      return;
    }

    const stillExists = groupedSales.some((sale) => sale.id === expandedSaleId);
    if (!stillExists) {
      setExpandedSaleId(null);
    }
  }, [groupedSales, expandedSaleId]);

  const [yearRaw, monthRaw, dayRaw] = dateFilter.split('-');
  const selectedYear = Number(yearRaw);
  const selectedMonth = Number(monthRaw);
  const selectedDay = Number(dayRaw);
  const selectedDateLabel = formatDateLong(dateFilter);

  const formatDateInput = (year: number, month: number, day: number) => {
    const y = String(year);
    const m = String(month).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const monthName = calendarMonth.toLocaleDateString('es-ES', {
    month: 'long',
    year: 'numeric',
  });

  const startWeekday = new Date(
    calendarMonth.getFullYear(),
    calendarMonth.getMonth(),
    1,
  ).getDay();
  const normalizedStartWeekday = (startWeekday + 6) % 7;
  const daysInMonth = new Date(
    calendarMonth.getFullYear(),
    calendarMonth.getMonth() + 1,
    0,
  ).getDate();

  const leadingEmpty = Array.from({ length: normalizedStartWeekday }, (_, index) => ({
    key: `empty_start_${index}`,
    day: null as number | null,
  }));

  const dayCells = Array.from({ length: daysInMonth }, (_, index) => ({
    key: `day_${index + 1}`,
    day: index + 1,
  }));

  const trailingSlots = (7 - ((leadingEmpty.length + dayCells.length) % 7)) % 7;
  const trailingEmpty = Array.from({ length: trailingSlots }, (_, index) => ({
    key: `empty_end_${index}`,
    day: null as number | null,
  }));

  const calendarCells = [...leadingEmpty, ...dayCells, ...trailingEmpty];

  const moveMonth = (delta: number) => {
    setCalendarMonth(
      (current) => new Date(current.getFullYear(), current.getMonth() + delta, 1),
    );
  };

  const openCalendar = () => {
    if (selectedYear && selectedMonth) {
      setCalendarMonth(new Date(selectedYear, selectedMonth - 1, 1));
    }
    setIsCalendarVisible(true);
  };

  const selectDate = (day: number) => {
    const selected = formatDateInput(
      calendarMonth.getFullYear(),
      calendarMonth.getMonth() + 1,
      day,
    );
    setDateFilter(selected);
    setExpandedSaleId(null);
    setIsCalendarVisible(false);
    setLastUpdatedAt(new Date());
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Historial de ventas</Text>
        <Text style={styles.subtitle}>{sales.length} ventas registradas</Text>

        <View style={styles.filtersRow}>
          <Pressable onPress={openCalendar} style={styles.dateFilterChip}>
            <Text style={styles.dateFilterIcon}>📅</Text>
            <Text style={styles.dateFilterText}>{selectedDateLabel}</Text>
          </Pressable>
          <Pressable onPress={refreshHistory} style={styles.refreshButton}>
            <Text style={styles.refreshButtonText}>Actualizar</Text>
          </Pressable>
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Resumen del {selectedDateLabel}</Text>

          <View style={[styles.metricBox, styles.metricBoxBlue]}>
            <Text style={styles.metricLabel}>VENTAS REALIZADAS</Text>
            <Text style={[styles.metricValue, styles.metricValueBlue]}>{salesCount}</Text>
          </View>

          <View style={[styles.metricBox, styles.metricBoxGreen]}>
            <Text style={styles.metricLabel}>PRODUCTOS VENDIDOS</Text>
            <Text style={[styles.metricValue, styles.metricValueGreen]}>{soldProductsCount}</Text>
          </View>

          <View style={[styles.metricBox, styles.metricBoxYellow]}>
            <Text style={styles.metricLabel}>TOTAL VENDIDO</Text>
            <Text style={[styles.metricValue, styles.metricValueOrange]}>${totalSold.toFixed(2)}</Text>
          </View>
        </View>

        {groupedSales.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyEmoji}>📭</Text>
            <Text style={styles.emptyTitle}>Sin ventas este dia</Text>
            <Text style={styles.emptyText}>No se encontraron ventas para el {selectedDateLabel}</Text>
          </View>
        ) : (
          groupedSales.map((sale) => {
            const isExpanded = expandedSaleId === sale.id;
            return (
              <View key={sale.id} style={styles.historySaleCard}>
                <Pressable
                  onPress={() => setExpandedSaleId((current) => (current === sale.id ? null : sale.id))}
                  style={styles.historySaleHeader}
                >
                  <View style={styles.historySaleHeaderLeft}>
                    <Text style={styles.historyItemName}>Venta {new Date(sale.soldAt).toLocaleTimeString()}</Text>
                    <Text style={styles.historyItemMeta}>
                      {sale.items.length} producto(s) | {sale.units} unidad(es)
                    </Text>
                    <Text style={styles.historyItemMeta}>{new Date(sale.soldAt).toLocaleString()}</Text>
                  </View>
                  <View style={styles.historySaleHeaderRight}>
                    <Text style={styles.historyItemTotal}>${sale.total.toFixed(2)}</Text>
                    <Text style={styles.historyExpandArrow}>{isExpanded ? '▴' : '▾'}</Text>
                  </View>
                </Pressable>

                {isExpanded ? (
                  <View style={styles.historyDetailsWrap}>
                    {sale.items.map((item) => (
                      <View key={item.id} style={styles.historyDetailItem}>
                        {item.imageUri ? (
                          <Image source={{ uri: item.imageUri }} style={styles.historyDetailImage} />
                        ) : (
                          <View style={styles.historyDetailImagePlaceholder}>
                            <Text style={styles.historyDetailImagePlaceholderText}>Sin imagen</Text>
                          </View>
                        )}

                        <View style={styles.historyDetailMain}>
                          <Text style={styles.historyDetailName}>{item.productName}</Text>
                          <Text style={styles.historyDetailMeta}>Unidades: {item.quantity}</Text>
                        </View>

                        <Text style={styles.historyDetailTotal}>${item.lineTotal.toFixed(2)}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            );
          })
        )}

        <Text style={styles.updatedAtText}>Actualizado: {lastUpdatedAt.toLocaleTimeString()}</Text>
      </ScrollView>

      <Modal
        visible={isCalendarVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsCalendarVisible(false)}
      >
        <View style={styles.calendarBackdrop}>
          <View style={styles.calendarCard}>
            <View style={styles.calendarHeader}>
              <Pressable onPress={() => moveMonth(-1)} style={styles.calendarArrowButton}>
                <Text style={styles.calendarArrowText}>‹</Text>
              </Pressable>
              <Text style={styles.calendarMonthText}>{monthName}</Text>
              <Pressable onPress={() => moveMonth(1)} style={styles.calendarArrowButton}>
                <Text style={styles.calendarArrowText}>›</Text>
              </Pressable>
            </View>

            <View style={styles.calendarWeekRow}>
              {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((label, index) => (
                <Text key={`${label}_${index}`} style={styles.calendarWeekdayText}>{label}</Text>
              ))}
            </View>

            <View style={styles.calendarGrid}>
              {calendarCells.map((cell) => {
                if (!cell.day) {
                  return <View key={cell.key} style={styles.calendarDayEmptyCell} />;
                }

                const isSelected =
                  selectedYear === calendarMonth.getFullYear() &&
                  selectedMonth === calendarMonth.getMonth() + 1 &&
                  selectedDay === cell.day;

                return (
                  <Pressable
                    key={cell.key}
                    onPress={() => selectDate(cell.day as number)}
                    style={[styles.calendarDayCell, isSelected && styles.calendarDayCellSelected]}
                  >
                    <Text
                      style={[
                        styles.calendarDayText,
                        isSelected && styles.calendarDayTextSelected,
                      ]}
                    >
                      {cell.day}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              onPress={() => setIsCalendarVisible(false)}
              style={styles.calendarCloseButton}
            >
              <Text style={styles.calendarCloseButtonText}>Cerrar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [isStorageReady, setIsStorageReady] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [rawProducts, rawSales] = await Promise.all([
          AsyncStorage.getItem(PRODUCTS_STORAGE_KEY),
          AsyncStorage.getItem(SALES_STORAGE_KEY),
        ]);

        if (rawProducts) {
          const parsedProducts = JSON.parse(rawProducts) as Product[];
          if (Array.isArray(parsedProducts)) {
            setProducts(parsedProducts);
          }
        }

        if (rawSales) {
          const parsedSales = JSON.parse(rawSales) as SaleRecord[];
          if (Array.isArray(parsedSales)) {
            setSales(parsedSales);
          }
        }
      } catch (error) {
        console.error('Error loading inventory data:', error);
      } finally {
        setIsStorageReady(true);
      }
    };

    loadData();
  }, []);

  useEffect(() => {
    if (!isStorageReady) {
      return;
    }

    AsyncStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products)).catch((error: unknown) => {
      console.error('Error saving products:', error);
    });
  }, [products, isStorageReady]);

  useEffect(() => {
    if (!isStorageReady) {
      return;
    }

    AsyncStorage.setItem(SALES_STORAGE_KEY, JSON.stringify(sales)).catch((error: unknown) => {
      console.error('Error saving sales:', error);
    });
  }, [sales, isStorageReady]);

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <StatusBar barStyle="dark-content" backgroundColor="#eef4f0" />
        <Tab.Navigator
          screenOptions={({ route }) => ({
            ...tabNavigatorScreenOptions,
            tabBarLabelStyle: {
              fontSize: 12,
              fontWeight: '700',
              marginBottom: 2,
            },
            tabBarItemStyle: {
              paddingVertical: 2,
            },
            tabBarIcon: ({ color, focused }) => {
              if (route.name === 'Productos') {
                return (
                  <Text style={{ color, fontSize: 19 }}>{focused ? '📦' : '🧺'}</Text>
                );
              }

              if (route.name === 'Ventas') {
                return <Text style={{ color, fontSize: 19 }}>{focused ? '💵' : '🛒'}</Text>;
              }

              return <Text style={{ color, fontSize: 19 }}>{focused ? '📋' : '🧾'}</Text>;
            },
          })}
        >
          <Tab.Screen name="Productos">
            {() => <ProductsScreen products={products} setProducts={setProducts} />}
          </Tab.Screen>
          <Tab.Screen name="Ventas">
            {() => (
              <SalesScreen
                products={products}
                setProducts={setProducts}
                setSales={setSales}
              />
            )}
          </Tab.Screen>
          <Tab.Screen name="Historial">
            {() => <HistoryScreen sales={sales} products={products} />}
          </Tab.Screen>
        </Tab.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
