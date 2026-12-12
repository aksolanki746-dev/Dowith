import React, { useState } from 'react';
import { useShopping } from '../context/ShoppingContext';
import {
  X,
  Truck,
  Plus,
  Trash2,
  CheckCircle2,
  DollarSign,
  AlertCircle,
  ShieldCheck,
  Building2,
  Clock,
  ExternalLink,
  Phone,
  Check,
  Send,
  Sparkles,
  MapPin,
  PackageCheck
} from 'lucide-react';
import { ShippingCompany } from '../types/shopping';

export const ShippingManagerModal: React.FC = () => {
  const {
    isShippingManagerOpen,
    setIsShippingManagerOpen,
    shippingConfig,
    updateShippingConfig,
    addShippingCompany,
    updateShippingCompany,
    deleteShippingCompany,
    selectedShippingCompany,
    selectShippingCompany
  } = useShopping();

  const [activeTab, setActiveTab] = useState<'settings' | 'companies' | 'add_company'>('settings');

  // Pricing Form State
  const [selectedCompanyId, setSelectedCompanyId] = useState(shippingConfig.selectedCompanyId || 'ship-bluedart');
  const [standardPrice, setStandardPrice] = useState(String(shippingConfig.standardShippingPrice ?? 4.99));
  const [expressPrice, setExpressPrice] = useState(String(shippingConfig.expressShippingPrice ?? 9.99));
  const [freeThreshold, setFreeThreshold] = useState(String(shippingConfig.freeShippingThreshold ?? 50.00));
  const [enableExpress, setEnableExpress] = useState(shippingConfig.enableExpressShipping ?? true);
  const [originCity, setOriginCity] = useState(shippingConfig.originCity || 'Mumbai');
  const [originState, setOriginState] = useState(shippingConfig.originState || 'Maharashtra');
  const [originPincode, setOriginPincode] = useState(shippingConfig.originPincode || '400001');

  // Add Company Form State ("CREATE SHIPMNT ORICE SHIPMENT COMPANY TO :-_______")
  const [newCompanyName, setNewCompanyName] = useState('');
  const [newCompanyCode, setNewCompanyCode] = useState('');
  const [newServiceType, setNewServiceType] = useState('Express Parcel & Surface Delivery');
  const [newStandardDays, setNewStandardDays] = useState('2-4 Business Days');
  const [newExpressDays, setNewExpressDays] = useState('1-2 Business Days');
  const [newStandardPrice, setNewStandardPrice] = useState('4.99');
  const [newExpressPrice, setNewExpressPrice] = useState('9.99');
  const [newTrackingUrl, setNewTrackingUrl] = useState('https://track.example.com/{TRACK}');
  const [newSupportPhone, setNewSupportPhone] = useState('1800-000-0000');
  const [newBadge, setNewBadge] = useState('Verified Partner');
  const [setAsActiveImmediately, setSetAsActiveImmediately] = useState(true);

  // Status message
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isShippingManagerOpen) return null;

  // Handle saving general shipping pricing settings
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const stdPriceNum = parseFloat(standardPrice);
    const expPriceNum = parseFloat(expressPrice);
    const threshNum = parseFloat(freeThreshold);

    if (isNaN(stdPriceNum) || stdPriceNum < 0) {
      setErrorMsg('Please enter a valid standard shipment price.');
      setIsSaving(false);
      return;
    }

    try {
      const res = await updateShippingConfig({
        selectedCompanyId,
        standardShippingPrice: stdPriceNum,
        expressShippingPrice: isNaN(expPriceNum) ? 9.99 : expPriceNum,
        freeShippingThreshold: isNaN(threshNum) ? 50.00 : threshNum,
        enableExpressShipping: enableExpress,
        originCity: originCity.trim(),
        originState: originState.trim(),
        originPincode: originPincode.trim()
      });

      if (res.success) {
        setSuccessMsg('Shipment prices and shipping partner settings updated successfully!');
      } else {
        setErrorMsg(res.error || 'Failed to update shipping configuration.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred while saving.');
    } finally {
      setIsSaving(false);
    }
  };

  // Handle adding new shipping company
  const handleAddCompanySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!newCompanyName.trim()) {
      setErrorMsg('Shipment company name is required.');
      return;
    }

    setIsSaving(true);
    try {
      const res = await addShippingCompany({
        name: newCompanyName.trim(),
        code: (newCompanyCode || newCompanyName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8)).toUpperCase(),
        serviceType: newServiceType.trim() || 'Express Parcel Logistics',
        standardDays: newStandardDays.trim() || '2-4 Days',
        expressDays: newExpressDays.trim() || '1-2 Days',
        standardPrice: parseFloat(newStandardPrice) || 4.99,
        expressPrice: parseFloat(newExpressPrice) || 9.99,
        trackingUrlPattern: newTrackingUrl.trim(),
        supportPhone: newSupportPhone.trim() || undefined,
        badge: newBadge.trim() || undefined,
        isActive: true,
        isDefault: setAsActiveImmediately
      });

      if (res.success) {
        setSuccessMsg(`Shipment company "${newCompanyName}" created successfully and configured for delivery!`);
        if (setAsActiveImmediately && res.company) {
          setSelectedCompanyId(res.company.id);
        }
        setNewCompanyName('');
        setNewCompanyCode('');
        setActiveTab('companies');
      } else {
        setErrorMsg(res.error || 'Failed to add shipment company.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to add shipment company.');
    } finally {
      setIsSaving(false);
    }
  };

  // Quick preset company helper
  const handleQuickPreset = (presetName: string, presetCode: string, trackingUrl: string, badgeName: string) => {
    setNewCompanyName(presetName);
    setNewCompanyCode(presetCode);
    setNewTrackingUrl(trackingUrl);
    setNewBadge(badgeName);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="w-full max-w-3xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-sky-950 via-slate-900 to-blue-950 text-white flex items-center justify-between border-b border-sky-800/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-600/30 border border-sky-400/40 flex items-center justify-center text-sky-300 shadow-inner">
              <Truck className="w-5 h-5 text-sky-200" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-white tracking-tight">Shipment Price & Shipping Company</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/30 text-sky-200 border border-sky-400/30">
                  {selectedShippingCompany?.name || 'Active Carrier'}
                </span>
              </div>
              <p className="text-xs text-sky-200/70">
                Configure shipment pricing, free delivery rules, and logistics carrier companies
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsShippingManagerOpen(false)}
            className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center justify-between px-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-xs font-semibold overflow-x-auto">
          <div className="flex gap-2 shrink-0">
            <button
              onClick={() => setActiveTab('settings')}
              className={`py-3.5 px-3 border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'settings'
                  ? 'border-sky-600 text-sky-600 dark:text-sky-400 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <DollarSign className="w-3.5 h-3.5" />
              <span>Shipment Price & Rules</span>
            </button>
            <button
              onClick={() => setActiveTab('companies')}
              className={`py-3.5 px-3 border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'companies'
                  ? 'border-sky-600 text-sky-600 dark:text-sky-400 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Carriers ({shippingConfig.companies.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('add_company')}
              className={`py-3.5 px-3 border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'add_company'
                  ? 'border-sky-600 text-sky-600 dark:text-sky-400 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <Plus className="w-3.5 h-3.5 text-sky-500" />
              <span>+ Add Shipment Company</span>
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-slate-400 shrink-0">
            <PackageCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Store Checkout Ready</span>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1 text-xs text-slate-700 dark:text-slate-200">
          
          {successMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 font-medium text-xs flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 font-medium text-xs flex items-center gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* TAB 1: SHIPMENT PRICING & SETTINGS */}
          {activeTab === 'settings' && (
            <form onSubmit={handleSaveSettings} className="space-y-4">
              
              {/* Highlight Banner */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-sky-500/10 via-blue-500/10 to-transparent border border-sky-500/20 flex items-start gap-3">
                <div className="p-2 rounded-xl bg-sky-500/20 text-sky-600 dark:text-sky-300 shrink-0">
                  <Truck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white">Active Shipment Company & Pricing Rate</h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                    Orders placed on the web store and mobile app will calculate delivery fees and assign tracking numbers through the selected shipment partner.
                  </p>
                </div>
              </div>

              {/* Active Shipment Company Selector */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Active Shipment Company TO: *
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-sky-500 absolute left-3 top-2.5" />
                  <select
                    value={selectedCompanyId}
                    onChange={(e) => setSelectedCompanyId(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 font-semibold"
                  >
                    {shippingConfig.companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} — ({c.serviceType}) [{c.standardDays}]
                      </option>
                    ))}
                  </select>
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  Carrier selected here is displayed on the customer checkout drawer and in order tracking.
                </p>
              </div>

              {/* Price Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Standard Shipping Price ($) *
                  </label>
                  <div className="relative">
                    <span className="text-slate-400 absolute left-3 top-2 font-bold">$</span>
                    <input
                      type="number"
                      required
                      min="0"
                      step="0.01"
                      value={standardPrice}
                      onChange={(e) => setStandardPrice(e.target.value)}
                      placeholder="4.99"
                      className="w-full pl-7 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 font-bold"
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 mt-0.5 block">Standard 2-4 days rate</span>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Express Shipping Price ($) *
                  </label>
                  <div className="relative">
                    <span className="text-slate-400 absolute left-3 top-2 font-bold">$</span>
                    <input
                      type="number"
                      required
                      min="0"
                      step="0.01"
                      value={expressPrice}
                      onChange={(e) => setExpressPrice(e.target.value)}
                      placeholder="9.99"
                      className="w-full pl-7 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 font-bold"
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 mt-0.5 block">Priority 1-2 days rate</span>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Free Shipping Threshold ($) *
                  </label>
                  <div className="relative">
                    <span className="text-slate-400 absolute left-3 top-2 font-bold">$</span>
                    <input
                      type="number"
                      required
                      min="0"
                      step="0.01"
                      value={freeThreshold}
                      onChange={(e) => setFreeThreshold(e.target.value)}
                      placeholder="50.00"
                      className="w-full pl-7 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 font-bold text-emerald-600 dark:text-emerald-400"
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 mt-0.5 block">Free delivery above this cart sum</span>
                </div>
              </div>

              {/* Dispatch Hub details */}
              <div className="p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span className="font-bold text-xs text-slate-900 dark:text-white">
                    Warehouse & Dispatch Origin Hub
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-1">Origin City</label>
                    <input
                      type="text"
                      value={originCity}
                      onChange={(e) => setOriginCity(e.target.value)}
                      placeholder="e.g. Mumbai, New York"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-1">State / Province</label>
                    <input
                      type="text"
                      value={originState}
                      onChange={(e) => setOriginState(e.target.value)}
                      placeholder="e.g. Maharashtra, California"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-1">Postal / ZIP Code</label>
                    <input
                      type="text"
                      value={originPincode}
                      onChange={(e) => setOriginPincode(e.target.value)}
                      placeholder="e.g. 400001"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg text-xs font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Express Shipping Option Toggle */}
              <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
                <div className="space-y-0.5">
                  <span className="font-bold text-xs text-slate-900 dark:text-white">
                    Offer Express 1-2 Day Delivery to Shoppers
                  </span>
                  <p className="text-[11px] text-slate-500">
                    Allows customers to choose faster priority dispatch at checkout for an additional fee.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableExpress}
                    onChange={(e) => setEnableExpress(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-sky-600"></div>
                </label>
              </div>

              {/* Save Button */}
              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsShippingManagerOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer font-semibold"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 active:scale-98 text-white font-bold transition shadow-lg flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span>{isSaving ? 'Saving Settings...' : 'Save Shipment Pricing & Carrier'}</span>
                </button>
              </div>

            </form>
          )}

          {/* TAB 2: CARRIER COMPANIES LIST */}
          {activeTab === 'companies' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-1">
                <span className="text-slate-500 font-medium">
                  Logistics partners available for shipping order fulfillment
                </span>
                <button
                  onClick={() => setActiveTab('add_company')}
                  className="text-xs text-sky-600 dark:text-sky-400 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Company Partner</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {shippingConfig.companies.map((company) => {
                  const isCurrentActive = company.id === selectedCompanyId;
                  return (
                    <div
                      key={company.id}
                      className={`p-4 rounded-2xl border transition relative group flex flex-col justify-between ${
                        isCurrentActive
                          ? 'bg-sky-50/50 dark:bg-sky-950/30 border-sky-400 dark:border-sky-800 ring-2 ring-sky-500/30 shadow-md'
                          : 'bg-white dark:bg-slate-850 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div>
                        {/* Header */}
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                                {company.name}
                              </h4>
                              {company.badge && (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300">
                                  {company.badge}
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-slate-400 font-mono">
                              CODE: {company.code}
                            </span>
                          </div>

                          {isCurrentActive ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                              <Check className="w-3 h-3" />
                              <span>Active Carrier</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                selectShippingCompany(company.id);
                                setSelectedCompanyId(company.id);
                                setSuccessMsg(`Set "${company.name}" as the active shipment carrier!`);
                              }}
                              className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-sky-600 hover:text-white text-slate-600 dark:text-slate-300 text-[10px] font-bold transition cursor-pointer"
                            >
                              Set Active
                            </button>
                          )}
                        </div>

                        {/* Details */}
                        <div className="mt-2 text-xs space-y-1">
                          <p className="text-slate-600 dark:text-slate-300 text-[11px]">
                            {company.serviceType}
                          </p>
                          <div className="flex items-center gap-3 pt-1 text-[11px] font-medium text-slate-500">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3 text-sky-500" />
                              <span>Standard: {company.standardDays}</span>
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3 text-indigo-500" />
                              <span>Express: {company.expressDays}</span>
                            </span>
                          </div>
                        </div>

                        {/* Rates */}
                        <div className="flex items-center gap-3 mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                          <div>
                            <span className="text-[10px] text-slate-400 block">Base Rate</span>
                            <span className="font-bold text-slate-900 dark:text-white">
                              ${company.standardPrice.toFixed(2)}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">Express Rate</span>
                            <span className="font-bold text-indigo-600 dark:text-indigo-400">
                              ${company.expressPrice.toFixed(2)}
                            </span>
                          </div>
                          {company.supportPhone && (
                            <div className="ml-auto text-right">
                              <span className="text-[10px] text-slate-400 block">Support</span>
                              <span className="font-mono text-[10px] text-slate-600 dark:text-slate-300 flex items-center gap-1 justify-end">
                                <Phone className="w-2.5 h-2.5 text-slate-400" />
                                {company.supportPhone}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Card Footer */}
                      <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                        {company.trackingUrlPattern ? (
                          <span className="text-[10px] text-slate-400 truncate max-w-[200px]" title={company.trackingUrlPattern}>
                            {company.trackingUrlPattern}
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400">Standard API Sync</span>
                        )}

                        <div className="flex items-center gap-1 ml-auto">
                          <button
                            type="button"
                            onClick={() => deleteShippingCompany(company.id)}
                            className="p-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500 hover:text-rose-600 transition cursor-pointer"
                            title="Delete carrier"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: ADD NEW SHIPMENT COMPANY ("CREATE SHIPMNT ORICE SHIPMENT COMPANY TO :-_______") */}
          {activeTab === 'add_company' && (
            <form onSubmit={handleAddCompanySubmit} className="space-y-4">
              
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-sky-500/10 via-indigo-500/10 to-transparent border border-sky-500/20 flex items-start gap-3">
                <div className="p-2 rounded-xl bg-sky-500/20 text-sky-600 dark:text-sky-300 shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white">
                    Create Shipment Company TO :-_______
                  </h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                    Register a new logistics courier partner (e.g. Blue Dart, Delhivery, DTDC, Shiprocket, Ekart, FedEx, Shadowfax, India Post) and set their shipment prices.
                  </p>
                </div>
              </div>

              {/* Quick Preset Buttons */}
              <div>
                <span className="block text-[10px] font-bold text-slate-500 mb-1.5">
                  Popular Shipping Partners (1-Click Fill):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleQuickPreset('Blue Dart Express', 'BLUEDART', 'https://www.bluedart.com/tracking?track={TRACK}', 'Aviation Express')}
                    className="px-2.5 py-1 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 text-xs font-bold hover:bg-sky-200 transition cursor-pointer"
                  >
                    + Blue Dart
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickPreset('Delhivery Logistics', 'DELHIVERY', 'https://www.delhivery.com/track/package/{TRACK}', 'eCommerce Network')}
                    className="px-2.5 py-1 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 text-xs font-bold hover:bg-sky-200 transition cursor-pointer"
                  >
                    + Delhivery
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickPreset('DTDC Express', 'DTDC', 'https://www.dtdc.in/tracking/tracking_results.asp?trno={TRACK}', 'Priority Courier')}
                    className="px-2.5 py-1 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 text-xs font-bold hover:bg-sky-200 transition cursor-pointer"
                  >
                    + DTDC
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickPreset('Shiprocket 360', 'SHIPROCKET', 'https://shiprocket.co/tracking/{TRACK}', 'AI Multi-Carrier')}
                    className="px-2.5 py-1 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 text-xs font-bold hover:bg-sky-200 transition cursor-pointer"
                  >
                    + Shiprocket
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickPreset('India Post Speed Post', 'INDIAPOST', 'https://www.indiapost.gov.in/vas/pages/trackconsignment.aspx?consNo={TRACK}', 'National Postal')}
                    className="px-2.5 py-1 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 text-xs font-bold hover:bg-sky-200 transition cursor-pointer"
                  >
                    + India Post
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickPreset('Ekart Logistics', 'EKART', 'https://ekartlogistics.com/track/{TRACK}', 'Pan-India Express')}
                    className="px-2.5 py-1 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 text-xs font-bold hover:bg-sky-200 transition cursor-pointer"
                  >
                    + Ekart
                  </button>
                </div>
              </div>

              {/* Company Name & Code */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Shipment Company Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newCompanyName}
                    onChange={(e) => setNewCompanyName(e.target.value)}
                    placeholder="e.g. Blue Dart, Delhivery, DTDC, FedEx, Shiprocket"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Carrier Short Code
                  </label>
                  <input
                    type="text"
                    value={newCompanyCode}
                    onChange={(e) => setNewCompanyCode(e.target.value.toUpperCase())}
                    placeholder="e.g. BLUEDART, DELHIVERY"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 uppercase font-mono"
                  />
                </div>
              </div>

              {/* Service Type & Badge */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Service Type
                  </label>
                  <input
                    type="text"
                    value={newServiceType}
                    onChange={(e) => setNewServiceType(e.target.value)}
                    placeholder="e.g. Domestic Air Express, Surface Logistics"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Badge / Tag
                  </label>
                  <input
                    type="text"
                    value={newBadge}
                    onChange={(e) => setNewBadge(e.target.value)}
                    placeholder="e.g. Official Partner, Top Rated"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
                  />
                </div>
              </div>

              {/* Delivery Days & Prices */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Standard Delivery Window & Price ($)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={newStandardDays}
                      onChange={(e) => setNewStandardDays(e.target.value)}
                      placeholder="e.g. 2-4 Days"
                      className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                    />
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={newStandardPrice}
                      onChange={(e) => setNewStandardPrice(e.target.value)}
                      placeholder="$4.99"
                      className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Express Delivery Window & Price ($)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={newExpressDays}
                      onChange={(e) => setNewExpressDays(e.target.value)}
                      placeholder="e.g. 1-2 Days"
                      className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                    />
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={newExpressPrice}
                      onChange={(e) => setNewExpressPrice(e.target.value)}
                      placeholder="$9.99"
                      className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* Tracking URL Pattern & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Tracking URL Pattern (Use {'{TRACK}'} placeholder)
                  </label>
                  <input
                    type="text"
                    value={newTrackingUrl}
                    onChange={(e) => setNewTrackingUrl(e.target.value)}
                    placeholder="https://www.carrier.com/track/{TRACK}"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 font-mono text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Carrier Support Helpline
                  </label>
                  <input
                    type="text"
                    value={newSupportPhone}
                    onChange={(e) => setNewSupportPhone(e.target.value)}
                    placeholder="e.g. 1800-233-1234"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
                  />
                </div>
              </div>

              {/* Set As Active Toggle */}
              <div className="flex items-center gap-3 pt-2">
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={setAsActiveImmediately}
                    onChange={(e) => setSetAsActiveImmediately(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-sky-600"></div>
                </label>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Set this company as the active delivery carrier for the store immediately
                </span>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('companies')}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 active:scale-98 text-white font-bold transition shadow-lg flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isSaving ? 'Registering Partner...' : '+ Register Shipment Company'}</span>
                </button>
              </div>

            </form>
          )}

        </div>

      </div>
    </div>
  );
};
