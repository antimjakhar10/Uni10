const SHIPROCKET_BASE_URL = 'https://apiv2.shiprocket.in/v1/external';
let cachedToken = null;
let tokenExpiry = null;

async function getAuthToken() {
  console.log('🔐 [SHIPROCKET AUTH] Checking for cached token...');
  if (cachedToken && tokenExpiry && Date.now() < tokenExpiry) {
    console.log('✅ [SHIPROCKET AUTH] Using cached token (expires in:', Math.floor((tokenExpiry - Date.now()) / 1000 / 60), 'minutes)');
    return cachedToken;
  }

  console.log('🔑 [SHIPROCKET AUTH] No valid cached token, requesting new token...');
  console.log('📧 [SHIPROCKET AUTH] Email:', process.env.SHIPROCKET_API_EMAIL ? '✓ Set' : '✗ NOT SET');
  console.log('🔒 [SHIPROCKET AUTH] Password:', process.env.SHIPROCKET_API_PASSWORD ? '✓ Set' : '✗ NOT SET');

  try {
    const authUrl = `${SHIPROCKET_BASE_URL}/auth/login`;
    console.log('🌐 [SHIPROCKET AUTH] Requesting token from:', authUrl);

    const response = await fetch(authUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: process.env.SHIPROCKET_API_EMAIL,
        password: process.env.SHIPROCKET_API_PASSWORD,
      }),
    });

    console.log('📡 [SHIPROCKET AUTH] Response status:', response.status, response.statusText);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ [SHIPROCKET AUTH] Authentication failed');
      console.error('❌ [SHIPROCKET AUTH] Response:', errorText);
      let error;
      try {
        error = JSON.parse(errorText);
      } catch (e) {
        error = { message: errorText || 'Unknown error' };
      }
      throw new Error(error.message || 'Auth failed');
    }

    const data = await response.json();
    console.log('✅ [SHIPROCKET AUTH] Authentication successful');
    console.log('🎫 [SHIPROCKET AUTH] Token received:', data.token ? '✓ Yes' : '✗ No token in response');
    console.log('📊 [SHIPROCKET AUTH] Full response:', JSON.stringify(data, null, 2));

    if (!data.token) {
      console.error('❌ [SHIPROCKET AUTH] No token in response');
      throw new Error('No token received from Shiprocket');
    }

    cachedToken = data.token;
    tokenExpiry = Date.now() + (23 * 60 * 60 * 1000);
    console.log('⏰ [SHIPROCKET AUTH] Token cached, expires in 23 hours');

    return cachedToken;
  } catch (error) {
    console.error('💥 [SHIPROCKET AUTH] CRITICAL ERROR:', error.message);
    console.error('💥 [SHIPROCKET AUTH] Error stack:', error.stack);
    throw new Error('Failed to authenticate with Shiprocket');
  }
}

async function getTrackingDetails(trackingNumber) {
  try {
    const token = await getAuthToken();

    const response = await fetch(`${SHIPROCKET_BASE_URL}/courier/track/number/${trackingNumber}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      return {
        trackingNumber,
        status: 'not_found',
        message: 'Tracking information not available',
      };
    }

    const data = await response.json();

    if (data && data.tracking_data) {
      const tracking = data.tracking_data;
      return {
        trackingNumber,
        status: tracking.shipment_status || 'unknown',
        currentLocation: tracking.current_location || 'unknown',
        lastUpdate: tracking.last_updated || null,
        events: tracking.track_events || [],
        estimatedDelivery: tracking.estimated_delivery_date || null,
        carrier: tracking.courier_name || 'Shiprocket',
      };
    }

    return {
      trackingNumber,
      status: 'not_found',
      message: 'Tracking information not available',
    };
  } catch (error) {
    console.error('Shiprocket tracking error:', error.message);
    throw new Error('Failed to fetch tracking details from Shiprocket');
  }
}

async function searchOrdersByPhone(phone) {
  try {
    const token = await getAuthToken();

    const url = new URL(`${SHIPROCKET_BASE_URL}/orders/search`);
    url.searchParams.set('search_type', 'mobile_number');
    url.searchParams.set('search_value', phone);

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      return [];
    }

    const data = await response.json();
    return data.data || [];
  } catch (error) {
    console.error('Shiprocket search error:', error.message);
    return [];
  }
}

async function getShipmentTrack(shipmentId) {
  try {
    const token = await getAuthToken();

    const response = await fetch(`${SHIPROCKET_BASE_URL}/shipments/track/shipment/${shipmentId}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();

    if (data && data.track_shipments && data.track_shipments.length > 0) {
      const shipment = data.track_shipments[0];
      return {
        shipmentId,
        orderId: shipment.order_id,
        trackingNumber: shipment.track_id,
        status: shipment.shipment_status,
        carrier: shipment.courier_company_name,
        currentLocation: shipment.current_location,
        estimatedDelivery: shipment.estimated_delivery,
        events: shipment.track_events || [],
        lastUpdate: shipment.last_updated,
      };
    }

    return null;
  } catch (error) {
    console.error('Shiprocket shipment track error:', error.message);
    throw new Error('Failed to fetch shipment tracking');
  }
}

async function getAreaWiseCharges(pincode) {
  try {
    const token = await getAuthToken();

    const response = await fetch(`${SHIPROCKET_BASE_URL}/settings/warehouse/serviceability`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        pickup_postcode: process.env.SHIPROCKET_PICKUP_PINCODE || '110001',
        delivery_postcode: String(pincode),
        weight: 0.5,
        cod: 1,
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      console.warn('Shiprocket serviceability check failed:', error);
      return {
        available: false,
        charges: 0,
        message: 'Service not available for this area',
      };
    }

    const data = await response.json();

    if (data.status === 200 && data.data && data.data.length > 0) {
      const serviceOption = data.data[0];
      return {
        pincode,
        available: true,
        charges: Number(serviceOption.rate || 0),
        serviceName: serviceOption.name || 'Standard',
        deliveryDays: Number(serviceOption.delivery_days || 0),
        courierCompany: serviceOption.courier_name || 'Shiprocket',
      };
    }

    return {
      available: false,
      charges: 0,
      message: 'Service not available for this area',
    };
  } catch (error) {
    console.error('Shiprocket area charges error:', error.message);
    return {
      available: false,
      charges: 0,
      message: 'Failed to fetch shipping charges',
    };
  }
}

async function createOrder(orderData) {
  console.log('🚀 [SHIPROCKET] Starting order creation process...');
  console.log('📦 [SHIPROCKET] Order data received:', JSON.stringify(orderData, null, 2));

  try {
    console.log('🔑 [SHIPROCKET] Getting authentication token...');
    const token = await getAuthToken();
    console.log('✅ [SHIPROCKET] Authentication token obtained successfully');

    // Map order data to Shiprocket format
    console.log('🗺️ [SHIPROCKET] Mapping country and payment method...');
    console.log('🗺️ [SHIPROCKET] Original paymentMethod:', orderData.paymentMethod);
    console.log('🗺️ [SHIPROCKET] Billing country: India');
    console.log('🗺️ [SHIPROCKET] Shipping country: India');
    console.log('🗺️ [SHIPROCKET] Billing pincode:', orderData.pincode || orderData.customer?.pincode);
    console.log('🗺️ [SHIPROCKET] Shipping pincode:', orderData.pincode || orderData.customer?.pincode);
    console.log('🏭 [SHIPROCKET] Pickup location:', process.env.SHIPROCKET_PICKUP_LOCATION || 'Primary');
    console.log('🏭 [SHIPROCKET] Channel ID:', process.env.SHIPROCKET_CHANNEL_ID || '(empty)');

    const paymentMethodMapped = orderData.paymentMethod === 'COD' ? 'cod' : 'prepaid';
    console.log('💳 [SHIPROCKET] Mapped payment_method:', paymentMethodMapped);

    const shiprocketOrder = {
      order_id: String(orderData._id || orderData.id),
      order_date: new Date().toISOString(),
      pickup_location: process.env.SHIPROCKET_PICKUP_LOCATION || 'warehouse',
      channel_id: process.env.SHIPROCKET_CHANNEL_ID || '',
      comment: orderData.notes || '',
      billing_customer_name: orderData.name || orderData.customer?.name || '',
      billing_last_name: '',
      billing_address: orderData.postOfficeAddress || orderData.customer?.postOfficeAddress || orderData.address || orderData.customer?.address || '',
      billing_address_2: orderData.streetAddress || orderData.customer?.streetAddress || '',
      billing_address_3: orderData.address || orderData.customer?.address || '',
      billing_city: orderData.city || orderData.customer?.city || '',
      billing_pincode: String(orderData.pincode || orderData.customer?.pincode || ''),
      billing_state: orderData.state || orderData.customer?.state || '',
      billing_country: 'India',
      billing_email: orderData.email || '',
      billing_phone: String(orderData.phone || orderData.customer?.phone || ''),
      shipping_is_billing: true,
      shipping_customer_name: orderData.name || orderData.customer?.name || '',
      shipping_last_name: '',
      shipping_address: orderData.postOfficeAddress || orderData.customer?.postOfficeAddress || orderData.address || orderData.customer?.address || '',
      shipping_address_2: orderData.streetAddress || orderData.customer?.streetAddress || '',
      shipping_address_3: orderData.address || orderData.customer?.address || '',
      shipping_city: orderData.city || orderData.customer?.city || '',
      shipping_pincode: String(orderData.pincode || orderData.customer?.pincode || ''),
      shipping_state: orderData.state || orderData.customer?.state || '',
      shipping_country: 'India',
      shipping_phone: String(orderData.phone || orderData.customer?.phone || ''),
      order_items: (orderData.items || []).map(item => ({
        name: item.title || item.name || '',
        sku: item.sku || String(item.id || item.productId || ''),
        units: Number(item.qty || 1),
        selling_price: Number(item.price || 0),
        discount: Number(item.discountAmount || 0),
        tax: 0,
        hsn: item.hsn || '61091000',
      })),
      payment_method: paymentMethodMapped,
      shipping_charges: Number(orderData.shipping || 0),
      giftwrap_charges: 0,
      transaction_charges: 0,
      total_discount: Number(orderData.discountAmount || 0),
      sub_total: Number(orderData.subtotal || orderData.total || 0),
      length: 10,
      breadth: 10,
      height: 10,
      weight: 0.5,
    };

    console.log('📋 [SHIPROCKET] Mapped Shiprocket order data:', JSON.stringify(shiprocketOrder, null, 2));
    console.log('🌐 [SHIPROCKET] Sending request to Shiprocket API:', `${SHIPROCKET_BASE_URL}/orders/create/adhoc`);
    console.log('📤 [SHIPROCKET] Request headers:', {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token.substring(0, 20)}...`,
    });

    const response = await fetch(`${SHIPROCKET_BASE_URL}/orders/create/adhoc`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(shiprocketOrder),
    });

    console.log('📡 [SHIPROCKET] Response status:', response.status, response.statusText);
    console.log('📡 [SHIPROCKET] Response headers:', Object.fromEntries(response.headers.entries()));
    console.log('📡 [SHIPROCKET] Response type:', response.type);
    console.log('📡 [SHIPROCKET] Response ok:', response.ok);

    const responseText = await response.text();
    console.log('📄 [SHIPROCKET] Raw response body:', responseText);

    if (!response.ok) {
      let error;
      try {
        error = JSON.parse(responseText);
      } catch (e) {
        error = { message: responseText || 'Unknown error' };
      }
      console.error('❌ [SHIPROCKET] Order creation failed:', JSON.stringify(error, null, 2));
      throw new Error(error.message || 'Failed to create order in Shiprocket');
    }

    let data;
    try {
      data = JSON.parse(responseText);
    } catch (e) {
      console.error('❌ [SHIPROCKET] Failed to parse response JSON:', responseText);
      throw new Error('Invalid response from Shiprocket');
    }

    console.log('📊 [SHIPROCKET] Parsed response data:', JSON.stringify(data, null, 2));

    // Check if response contains an error message
    if (data.message && data.message.toLowerCase().includes('wrong pickup location')) {
      console.error('❌ [SHIPROCKET] Invalid pickup location:', data.message);
      throw new Error(data.message);
    }

    // Check for successful order creation
    if (data.order_id || data.shipment_id || data.tracking_id) {
      console.log('✅ [SHIPROCKET] Order created successfully!');
      console.log('📝 [SHIPROCKET] Order ID:', data.order_id || shiprocketOrder.order_id);
      console.log('📦 [SHIPROCKET] Shipment ID:', data.shipment_id);
      console.log('🔍 [SHIPROCKET] Tracking ID:', data.tracking_id);
      return {
        success: true,
        orderId: data.order_id || shiprocketOrder.order_id,
        shipmentId: data.shipment_id,
        trackingId: data.tracking_id,
      };
    }

    // Check if response indicates success via status or message
    if (data.status === 200 || data.status === 201 || (data.message && !data.message.toLowerCase().includes('error') && !data.message.toLowerCase().includes('wrong'))) {
      console.log('✅ [SHIPROCKET] Order created successfully!');
      console.log('📝 [SHIPROCKET] Order ID:', data.order_id || shiprocketOrder.order_id);
      return {
        success: true,
        orderId: data.order_id || shiprocketOrder.order_id,
        shipmentId: data.shipment_id,
        trackingId: data.tracking_id,
      };
    }

    console.error('❌ [SHIPROCKET] Order creation failed - no order_id or shipment_id in response');
    throw new Error(data.message || 'Failed to create order in Shiprocket');
  } catch (error) {
    console.error('💥 [SHIPROCKET] CRITICAL ERROR:', error.message);
    console.error('💥 [SHIPROCKET] Error stack:', error.stack);
    throw new Error(`Failed to create order in Shiprocket: ${error.message}`);
  }
}

module.exports = {
  getAuthToken,
  getTrackingDetails,
  searchOrdersByPhone,
  getShipmentTrack,
  getAreaWiseCharges,
  createOrder,
};
