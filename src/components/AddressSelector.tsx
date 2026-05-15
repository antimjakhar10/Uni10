import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { MapPin, Plus, X } from 'lucide-react';

export interface Address {
  _id: string;
  name: string;
  phone: string;
  houseNumber: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  landmark?: string;
  isDefault?: boolean;
}

interface AddressSelectorProps {
  onAddressSelect: (address: Address) => void;
  selectedAddressId?: string;
}

export const AddressSelector: React.FC<AddressSelectorProps> = ({ onAddressSelect, selectedAddressId }) => {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [saving, setSaving] = useState(false);

  // Location dropdown states
  const [states, setStates] = useState<string[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [pincodes, setPincodes] = useState<string[]>([]);
  const [loadingStates, setLoadingStates] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);
  const [loadingPincodes, setLoadingPincodes] = useState(false);
  const [postOffices, setPostOffices] = useState<any[]>([]);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    houseNumber: '',
    area: '',
    postOfficeAddress: '',
    city: '',
    state: '',
    pincode: '',
    landmark: '',
  });

  useEffect(() => {
    fetchAddresses();
  }, []);

  // Fetch states on mount
  useEffect(() => {
    fetchStates();
  }, []);

  // Fetch cities when state changes
  useEffect(() => {
    if (formData.state) {
      fetchCitiesByState(formData.state);
    } else {
      setCities([]);
    }
  }, [formData.state]);

  // Fetch pincodes when city changes
  useEffect(() => {
    if (formData.city) {
      fetchPincodesByCity(formData.city);
    } else {
      setPincodes([]);
    }
  }, [formData.city]);

  // Fetch pincode details when pincode is manually entered
  useEffect(() => {
    if (formData.pincode && formData.pincode.length === 6) {
      fetchPincodeDetails(formData.pincode);
    } else {
      setPostOffices([]);
    }
  }, [formData.pincode]);

  const fetchStates = async () => {
    try {
      setLoadingStates(true);
      const { ok, json } = await api('/api/pincode/states');
      if (ok && Array.isArray(json?.data)) {
        setStates(json.data);
      }
    } catch (error) {
      console.error('Failed to fetch states:', error);
    } finally {
      setLoadingStates(false);
    }
  };

  const fetchCitiesByState = async (state: string) => {
    try {
      setLoadingCities(true);
      const { ok, json } = await api(`/api/pincode/state/${encodeURIComponent(state)}/cities`);
      if (ok && Array.isArray(json?.data)) {
        setCities(json.data);
      }
    } catch (error) {
      console.error('Failed to fetch cities:', error);
    } finally {
      setLoadingCities(false);
    }
  };

  const fetchPincodesByCity = async (city: string) => {
    try {
      setLoadingPincodes(true);
      const { ok, json } = await api(`/api/pincode/city/${encodeURIComponent(city)}`);
      if (ok && Array.isArray(json?.data)) {
        setPincodes(json.data);
      }
    } catch (error) {
      console.error('Failed to fetch pincodes:', error);
    } finally {
      setLoadingPincodes(false);
    }
  };

  const fetchPincodeDetails = async (pincode: string) => {
    if (!pincode || pincode.length !== 6) {
      return;
    }
    try {
      const response = await fetch(`/api/pincode/${pincode}`);
      const data = await response.json();
      if (data.success && data.state && data.district) {
        // Store post offices for address suggestions
        if (data.postOffices && data.postOffices.length > 0) {
          setPostOffices(data.postOffices);
        }

        // Auto-fill state, city, and post office address
        const shouldAutoFillPostOffice = !formData.postOfficeAddress && data.postOffices?.[0]?.name;

        // Set state and city together
        setFormData(prev => ({
          ...prev,
          state: data.state,
          city: data.district,
          ...(shouldAutoFillPostOffice ? { postOfficeAddress: data.postOffices[0].name } : {}),
        }));

        // Ensure the auto-filled state is in the states array
        setStates(prev => {
          if (!prev.includes(data.state)) {
            return [data.state, ...prev];
          }
          return prev;
        });

        // Fetch cities for the state and ensure the auto-filled city is included
        fetchCitiesByState(data.state).then(() => {
          // After cities are fetched, ensure the auto-filled city is in the list
          setCities(prev => {
            if (!prev.includes(data.district)) {
              return [data.district, ...prev];
            }
            return prev;
          });
        });

        // Show toast notification
        if (shouldAutoFillPostOffice) {
          toast.success(`Location auto-filled: ${data.state}, ${data.district}, ${data.postOffices[0].name}`);
        } else {
          toast.success(`Location auto-filled: ${data.state}, ${data.district}`);
        }
      }
    } catch (error) {
      console.error('Failed to fetch pincode details:', error);
    }
  };

  const fetchAddresses = async () => {
    try {
      setLoading(true);
      const { ok, json } = await api('/api/auth/addresses');
      if (ok && Array.isArray(json?.data)) {
        setAddresses(json.data);
      }
    } catch (error) {
      console.error('Failed to fetch addresses:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast.error('Name is required');
      return;
    }
    if (!formData.phone.trim()) {
      toast.error('Phone is required');
      return;
    }
    if (!/^\d{10}$/.test(formData.phone.trim())) {
      toast.error('Phone number must be exactly 10 digits');
      return;
    }
    if (!formData.houseNumber.trim()) {
      toast.error('House number/Street address is required');
      return;
    }
    if (!formData.area.trim()) {
      toast.error('Area/Address is required');
      return;
    }
    if (!formData.postOfficeAddress.trim()) {
      toast.error('Area/Colony/Post Office is required');
      return;
    }
    if (!formData.city.trim()) {
      toast.error('City is required');
      return;
    }
    if (!formData.state.trim()) {
      toast.error('State is required');
      return;
    }
    if (!formData.pincode.trim()) {
      toast.error('Pincode is required');
      return;
    }

    try {
      setSaving(true);
      const { ok, json } = await api('/api/auth/addresses', {
        method: 'POST',
        body: JSON.stringify({
          name: formData.name.trim(),
          phone: formData.phone.trim(),
          houseNumber: formData.houseNumber.trim(),
          area: formData.postOfficeAddress.trim() || formData.area.trim(),
          city: formData.city.trim(),
          state: formData.state.trim(),
          pincode: formData.pincode.trim(),
          landmark: formData.landmark.trim(),
          isDefault: addresses.length === 0,
        }),
      });

      if (ok && Array.isArray(json?.data)) {
        setAddresses(json.data);
        setFormData({
          name: '',
          phone: '',
          houseNumber: '',
          area: '',
          postOfficeAddress: '',
          city: '',
          state: '',
          pincode: '',
          landmark: '',
        });
        setShowAddForm(false);
        toast.success('Address added successfully');

        const newAddress = json.data[json.data.length - 1];
        onAddressSelect(newAddress);
      } else {
        toast.error(json?.message || 'Failed to add address');
      }
    } catch (error) {
      console.error('Error adding address:', error);
      toast.error('Failed to add address');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-2">
        <div className="h-4 bg-muted rounded animate-pulse" />
        <div className="h-4 bg-muted rounded animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Saved Addresses */}
      {addresses.length > 0 && !showAddForm && (
        <div className="space-y-2">
          <Label className="text-sm font-medium">Saved Addresses</Label>
          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {addresses.map((address) => (
              <Card
                key={address._id}
                className={`p-3 cursor-pointer transition-all ${
                  selectedAddressId === address._id
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/50'
                }`}
                onClick={() => onAddressSelect(address)}
              >
                <div className="flex items-start gap-3">
                  <MapPin className="h-4 w-4 text-muted-foreground flex-shrink-0 mt-1" />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm">{address.name}</div>
                    <div className="text-xs text-muted-foreground space-y-1 mt-1">
                      <div>{address.houseNumber}, {address.area}</div>
                      <div>{address.city}, {address.state} {address.pincode}</div>
                      {address.landmark && <div>Landmark: {address.landmark}</div>}
                      <div>Phone: {address.phone}</div>
                    </div>
                    {address.isDefault && (
                      <div className="mt-2 inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">
                        Default
                      </div>
                    )}
                  </div>
                  {selectedAddressId === address._id && (
                    <div className="text-primary text-sm font-semibold">✓</div>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Add New Address Form */}
      {showAddForm ? (
        <div className="border border-border rounded-lg p-4 bg-muted/30 space-y-3">
          <div className="flex items-center justify-between mb-2">
            <Label className="text-sm font-medium">Add New Address</Label>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-2">
            <Input
              placeholder="Full Name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              disabled={saving}
            />
            <Input
              placeholder="Phone Number"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={formData.phone}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, '').slice(0, 10);
                setFormData({ ...formData, phone: value });
              }}
              disabled={saving}
            />
            <Input
              placeholder="House No., Building Name"
              value={formData.houseNumber}
              onChange={(e) => setFormData({ ...formData, houseNumber: e.target.value })}
              disabled={saving}
            />
            <Input
              placeholder="Apartment, building, sector"
              value={formData.area}
              onChange={(e) => setFormData({ ...formData, area: e.target.value })}
              disabled={saving}
            />
            <div>
              <Label className="text-xs">Area / Colony / Post Office *</Label>
              <Input
                placeholder="Area, colony, or post office name"
                value={formData.postOfficeAddress}
                onChange={(e) => setFormData({ ...formData, postOfficeAddress: e.target.value })}
                disabled={saving}
                className="mt-1"
              />
              {postOffices.length > 0 && (
                <div className="mt-2">
                  <p className="text-xs text-muted-foreground mb-1">Suggested areas/colonies:</p>
                  <div className="flex flex-wrap gap-2">
                    {postOffices.slice(0, 8).map((po, index) => (
                      <button
                        key={index}
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, postOfficeAddress: po.name }))}
                        className="px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded border border-gray-300 transition-colors"
                      >
                        {po.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div>
              <Label className="text-xs">City *</Label>
              <Select
                value={formData.city}
                onValueChange={(value) => setFormData({ ...formData, city: value, pincode: '' })}
                disabled={!formData.state || loadingCities}
              >
                <SelectTrigger className="mt-1 bg-white border-gray-300">
                  <SelectValue placeholder={loadingCities ? 'Loading cities...' : 'Select city'} />
                </SelectTrigger>
                <SelectContent className="max-h-[200px] overflow-y-auto">
                  {cities.map((city) => (
                    <SelectItem key={city} value={city}>
                      {city}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">State *</Label>
              <Select
                value={formData.state}
                onValueChange={(value) => setFormData({ ...formData, state: value, city: '', pincode: '' })}
                disabled={loadingStates}
              >
                <SelectTrigger className="mt-1 bg-white border-gray-300">
                  <SelectValue placeholder={loadingStates ? 'Loading states...' : 'Select state'} />
                </SelectTrigger>
                <SelectContent className="max-h-[200px] overflow-y-auto">
                  {states.map((state) => (
                    <SelectItem key={state} value={state}>
                      {state}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Pincode *</Label>
              <div className="flex gap-2 mt-1">
                <Input
                  placeholder="Enter 6-digit pincode"
                  value={formData.pincode}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                    setFormData({ ...formData, pincode: value });
                  }}
                  disabled={saving}
                  className="flex-1"
                />
                {formData.city && pincodes.length > 0 && (
                  <Select
                    value={formData.pincode}
                    onValueChange={(value) => {
                      setFormData({ ...formData, pincode: value });
                      fetchPincodeDetails(value);
                    }}
                    disabled={loadingPincodes}
                  >
                    <SelectTrigger className="bg-white border-gray-300 w-32">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent className="max-h-[200px] overflow-y-auto">
                      {pincodes.map((pincode) => (
                        <SelectItem key={pincode} value={pincode}>
                          {pincode}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {formData.city && pincodes.length > 0 ? 'Type manually or select from dropdown' : 'Enter 6-digit pincode manually'}
              </p>
            </div>
            <Input
              placeholder="Landmark (optional)"
              value={formData.landmark}
              onChange={(e) => setFormData({ ...formData, landmark: e.target.value })}
              disabled={saving}
            />
          </div>

          <div className="flex gap-2 pt-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowAddForm(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleAddAddress}
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save Address'}
            </Button>
          </div>
        </div>
      ) : (
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowAddForm(true)}
          className="w-full"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add New Address
        </Button>
      )}
    </div>
  );
};
