import { AppLanguage, CollectionFilter, ColorKey, PresetProductCategory, Product, ProductCategory } from '../types/shop';

export const LANGUAGE_OPTIONS: Array<{
  code: AppLanguage;
  nativeLabel: string;
  flag: string;
}> = [
  { code: 'lo', nativeLabel: 'ພາສາລາວ', flag: '🇱🇦' },
  { code: 'th', nativeLabel: 'ภาษาไทย', flag: '🇹🇭' },
  { code: 'en', nativeLabel: 'English', flag: '🇬🇧' },
  { code: 'zh', nativeLabel: '中文', flag: '🇨🇳' },
];

export interface TranslationBundle {
  welcomeUser: string;
  backBtn: string;
  openMenuAria: string;
  menuDrawerTitle: string;
  menuProfile: string;
  menuNotifications: string;
  menuSupport: string;
  menuChangeLanguage: string;
  menuTerms: string;
  menuSwitchAccount: string;
  menuLogout: string;
  menuHalfHint: string;
  searchPlaceholder: string;
  searchBtn: string;
  scanBtn: string;
  noSearchMatch: string;
  tryImageScan: string;
  seeAllSearchResults: string;
  promoSlide1Badge: string;
  promoSlide1Title: string;
  promoSlide2BadgePrefix: string;
  promoSlide3Badge: string;
  claimCouponBtn: string;
  couponClaimedBtn: string;
  couponUsedBtn: string;
  viewPromoBtn: string;
  addToCartBtn: string;
  buyNowBtn: string;
  colAll: string;
  colPromo: string;
  colBestSeller: string;
  colTrending: string;
  colNewArrival: string;
  homeCatalogTitle: string;
  homeCatalogSubtitle: string;
  seeAllBtn: string;
  catalogKicker: string;
  catalogHeading: string;
  foundItemsPrefix: string;
  showingItemsPrefix: string;
  itemsUnit: string;
  loadMoreBtn: string;
  noCatalogResultsTitle: string;
  noCatalogResultsSubtitle: string;
  showAllProductsBtn: string;
  outOfStock: string;
  inStockPrefix: string;
  colorsUnit: string;
  sizesUnit: string;
  bogoBadge: string;
  bogoPromoLabel: string;
  chooseColor: string;
  chooseSize: string;
  sizeMainPrice: string;
  quantityLabel: string;
  tapPreviewHint: string;
  promoLabel: string;
  sizeVisualLabel: string;
  myCartTitle: string;
  shippingPaymentTitle: string;
  scanQrTitle: string;
  emptyCartTitle: string;
  emptyCartSubtitle: string;
  browseProductsBtn: string;
  choosePaymentChannel: string;
  shippingToPrefix: string;
  editAddressBtn: string;
  subtotalLabel: string;
  discount15Label: string;
  shippingFeeLabel: string;
  freeLabel: string;
  netTotalLabel: string;
  payCreateQrBtn: string;
  payEnterAddressBtn: string;
  createQrBtn: string;
  waitingBankNotice: string;
  paidRedirectNotice: string;
  testCallbackBtn: string;
  notificationsHeaderKicker: string;
  notificationsHeaderTitle: string;
  ordersTrackingKicker: string;
  ordersTrackingTitle: string;
  noOrdersYet: string;
  orderNumberLabel: string;
  totalPaidLabel: string;
  orderDetailsTitle: string;
  recipientLabel: string;
  addressLabel: string;
  branchLabel: string;
  profileKicker: string;
  profileTitle: string;
  addAddressBtn: string;
  logoutBtn: string;
  noAddressesSaved: string;
  adminConsoleTitle: string;
  adminConsoleSubtitle: string;
  supportKicker: string;
  supportTitle: string;
  supportDesc: string;
  contactChannelsTitle: string;
  contactChannelsDesc: string;
  chatWhatsapp: string;
  openFacebook: string;
  termsKicker: string;
  termsTitle: string;
  termsPlaceholderTitle: string;
  termsPlaceholderDesc: string;
  scanModalTitle: string;
  scanModalSubtitle: string;
  takePhotoBtn: string;
  chooseGalleryBtn: string;
  analyzingImage: string;
  matchedProductsTitle: string;
  similarityLabel: string;
  noScanMatch: string;
  changeAvatarBtn: string;
  uploadAvatarBtn: string;
  changeFrameBtn: string;
  framePickerTitle: string;
  framePickerSubtitle: string;
  confirmFrameBtn: string;
  viewLargeAvatarHint: string;
  largeAvatarTitle: string;
  editNameBtn: string;
  firstNameLabel: string;
  lastNameLabel: string;
  saveNameBtn: string;
  changePhoneBtn: string;
  changePhoneTitle: string;
  currentPhoneLabel: string;
  confirmPasswordLabel: string;
  confirmPasswordPlaceholder: string;
  sendOtpToOldPhoneBtn: string;
  otpSentToOldPhonePrefix: string;
  testOtpCodeLabel: string;
  enterOtpLabel: string;
  verifyOtpBtn: string;
  newPhoneLabel: string;
  newPhonePlaceholder: string;
  saveNewPhoneBtn: string;
  wrongPasswordError: string;
  wrongOtpError: string;
  invalidPhoneError: string;
  samePhoneError: string;
  duplicatePhoneError: string;
  resendOtpInPrefix: string;
  secondsUnit: string;
  resendOtpBtn: string;
  provinceLabel: string;
  shippingBranchLabel: string;
  saveLocationBtn: string;
  cancelBtn: string;
  addLocationTitle: string;
  emptyLocationsHint: string;
  shippingFlowTitle: string;
  stepSelectCarrier: string;
  stepSelectProvince: string;
  stepSelectDistrict: string;
  stepEnterBranch: string;
  branchPlaceholder: string;
  confirmShippingBtn: string;
  districtLabel: string;
  branchNameLabel: string;
  districtsUnit: string;
  walletTitle: string;
  walletSubtitle: string;
  addPaymentMethodBtn: string;
  selectBankLabel: string;
  realBankInfoNote: string;
  bankAccountNameLabel: string;
  bankAccountNamePlaceholder: string;
  bankAccountNameNumberError: string;
  bankAccountNumberLabel: string;
  bankAccountNumberPlaceholder: string;
  bankAccountNumberTextError: string;
  bankAccountNumberLengthError: string;
  verifyAccountPasswordLabel: string;
  verifyPasswordBtn: string;
  passwordVerifiedOk: string;
  confirmSaveBankBtn: string;
  emptyWalletHint: string;
  selectAllItems: string;
  selectedItemsLabel: string;
  selectItemToPayHint: string;
  systemFeeLabel: string;
  systemFeeRateHint: string;
  shippingSizeFeeLabel: string;
  shippingSizeRateHint: string;
  grandTotalLabel: string;
  paySelectedBtn: string;
  confirmAddressStepTitle: string;
  confirmAddressNextBtn: string;
  selectBankStepTitle: string;
  selectBankStepSubtitle: string;
  linkedAccountBadge: string;
  confirmBankShowQrBtn: string;
  sampleQrBadge: string;
  sampleQrNote: string;
  sizeLabel: string;
  qtyLabel: string;
  soldCountPrefix: string;
  reviewsSectionTitle: string;
  reviewsUnit: string;
  verifiedBuyerBadge: string;
  writeReviewTitle: string;
  writeReviewPlaceholder: string;
  submitReviewBtn: string;
  storeLabel: string;
  deleteItemBtn: string;
  qrTabLabel: string;
  attachProofTabLabel: string;
  oneTimeScanBadge: string;
  qrTimeRemainingLabel: string;
  qrExpiredTitle: string;
  qrExpiredDesc: string;
  retryPaymentBtn: string;
  uploadSlipTitle: string;
  uploadSlipHint: string;
  slipNoteLabel: string;
  submitSlipBtn: string;
  slipRequiredError: string;
  attachedProofLabel: string;
  cancelPaymentBtn: string;
  storeReceiptTitle: string;
  viewReceiptBtn: string;
  printReceiptBtn: string;
  paidAtLabel: string;
  billNumberLabel: string;
  shippingCarrierLabel: string;
  customerPhoneLabel: string;
  receiptVerifiedNote: string;
  goToTrackingBtn: string;
  backToTopLabel: string;
  tabCart: string;
  tabPayment: string;
  tabPacking: string;
  tabShipping: string;
  tabHistory: string;
  statusPendingPayment: string;
  statusPaidSuccess: string;
  statusPackingSub: string;
  statusInDelivery: string;
  statusDeliveredSuccess: string;
  confirmReceivedBtn: string;
  continuePayBtn: string;
  advanceToPackingBtn: string;
  advanceToShippingBtn: string;
  rateAndReviewTitle: string;
  reviewPlaceholder: string;
  reviewedBadge: string;
  historyFilterFrom: string;
  historyFilterTo: string;
  historyFilterAll: string;
  historyFilterToday: string;
  historyFilter7Days: string;
  historyFilter30Days: string;
  historyClearFilter: string;
  emptyPaymentTab: string;
  emptyPackingTab: string;
  emptyShippingTab: string;
  emptyHistoryTab: string;
  deliveredAtLabel: string;
  orderTimeLabel: string;
  viewBillDetailsBtn: string;
  hideDetailsBtn: string;
  categories: Record<PresetProductCategory, string>;
  colors: Record<ColorKey, string>;
  orderSteps: string[];
}

export const TRANSLATIONS: Record<AppLanguage, TranslationBundle> = {
  lo: {
    welcomeUser: 'ຍິນດີຕ້ອນຮັບ',
    backBtn: 'ກັບຄືນ',
    openMenuAria: 'ເປີດເມນູດ້ານຂ້າງ',
    menuDrawerTitle: 'ເມນູລູກຄ້າ',
    menuProfile: 'ໂປຣໄຟລ໌',
    menuNotifications: 'ການແຈ້ງເຕືອນ',
    menuSupport: 'ຕິດຕໍ່ສູນບໍລິການ',
    menuChangeLanguage: 'ປ່ຽນພາສາ ແລະ ສະກຸນເງິນ',
    menuTerms: 'ເງື່ອນໄຂການໃຫ້ບໍລິການ',
    menuSwitchAccount: 'ການສະຫຼັບບັນຊີ',
    menuLogout: 'ອອກຈາກລະບົບ',
    menuHalfHint: 'ເລືອກພາສາທີ່ຕ້ອງການ (4 ພາສາ)',
    searchPlaceholder: 'ຄົ້ນຫາຊື່ສິນຄ້າ ເຄື່ອງໃຊ້ ຫຼື ເສື້ອຜ້າ...',
    searchBtn: 'ຄົ້ນຫາ',
    scanBtn: 'ສະແກນຮູບ',
    noSearchMatch: 'ບໍ່ພົບສິນຄ້າທີ່ກົງກັບ',
    tryImageScan: 'ລອງສະແກນຮູບສິນຄ້າທີ່ໃກ້ຄຽງແທນ',
    seeAllSearchResults: 'ເບິ່ງຜົນການຄົ້ນຫາທັງໝົດໃນໜ້າສິນຄ້າ',
    promoSlide1Badge: 'ສຳລັບສະມາຊິກໃໝ່ · ຫຼຸດ 15%',
    promoSlide1Title: 'ເກັບໂຄ້ດຫຼຸດ 15% ໃຊ້ໄດ້ເລີຍ',
    promoSlide2BadgePrefix: 'ຫຼຸດລາຄາ',
    promoSlide3Badge: 'ຊື້ 1 ແຖມ 1',
    claimCouponBtn: 'ເກັບໂຄ້ດຫຼຸດ 15%',
    couponClaimedBtn: 'ເກັບໂຄ້ດແລ້ວ · WELCOME15',
    couponUsedBtn: 'ໃຊ້ໂຄ້ດ WELCOME15 ແລ້ວ',
    viewPromoBtn: 'ເບິ່ງສິນຄ້າຫຼຸດລາຄາ',
    addToCartBtn: 'ໃສ່ກະຕ່າ',
    buyNowBtn: 'ສັ່ງຊື້ເລີຍ',
    colAll: 'ທັງໝົດ',
    colPromo: 'ໂປຣໂມຊັນ',
    colBestSeller: 'ຂາຍດີ',
    colTrending: 'ກຳລັງມາແຮງ',
    colNewArrival: 'ມາໃໝ່',
    homeCatalogTitle: 'ສິນຄ້າໜ້າຮ້ານ',
    homeCatalogSubtitle: 'ເລືອກສີ ແລະ ຂະໜາດທີ່ຕ້ອງການກ່ອນກົດສັ່ງໄດ້ທຸກລາຍການ',
    seeAllBtn: 'ເລືອກຕາມໝວດໝູ່',
    catalogKicker: 'ຮ້ານຄ້າ Mini Shop',
    catalogHeading: 'ສິນຄ້າທັງໝົດໃນຮ້ານ',
    foundItemsPrefix: 'ພົບ',
    showingItemsPrefix: 'ສະແດງ',
    itemsUnit: 'ລາຍການ',
    loadMoreBtn: 'ເບິ່ງສິນຄ້າເພີ່ມ',
    noCatalogResultsTitle: 'ຍັງບໍ່ພົບສິນຄ້າທີ່ຄົ້ນຫາ',
    noCatalogResultsSubtitle: 'ລອງພິມຄຳອື່ນ ຫຼື ກັບໄປເບິ່ງທຸກໝວດໝູ່',
    showAllProductsBtn: 'ເບິ່ງສິນຄ້າທັງໝົດ',
    outOfStock: 'ໝົດສະຕັອກ',
    inStockPrefix: 'ເຫຼືອ',
    colorsUnit: 'ສີ',
    sizesUnit: 'ຂະໜາດ',
    bogoBadge: '1 ແຖມ 1',
    bogoPromoLabel: 'ໂປຣ ຊື້ 1 ແຖມ 1 (ຮັບສິນຄ້າ 2 ຊິ້ນ)',
    chooseColor: 'ເລືອກສີ',
    chooseSize: 'ເລືອກຂະໜາດ',
    sizeMainPrice: 'ລາຄາຫຼັກ',
    quantityLabel: 'ຈຳນວນ',
    tapPreviewHint: 'ແຕະເລືອກສີ ຫຼື ຂະໜາດ ເພື່ອເບິ່ງຮູບຕົວຈິງກ່ອນສັ່ງ',
    promoLabel: 'ໂປຣໂມຊັນ',
    sizeVisualLabel: 'ຂະໜາດ',
    myCartTitle: 'ກະຕ່າຂອງຂ້ອຍ',
    shippingPaymentTitle: 'ທີ່ຢູ່ຈັດສົ່ງ ແລະ ຊຳລະເງິນ',
    scanQrTitle: 'ສະແກນ QR ໂອນເງິນ',
    emptyCartTitle: 'ກະຕ່າຍັງວ່າງຢູ່',
    emptyCartSubtitle: 'ລອງໄປເລືອກເບິ່ງສິນຄ້າໜ້າຫຼັກ ແລ້ວກົດໃສ່ກະຕ່າໄວ້ກ່ອນໄດ້ເລີຍ',
    browseProductsBtn: 'ກັບໄປເບິ່ງສິນຄ້າ',
    choosePaymentChannel: 'ເລືອກທະນາຄານທີ່ຈະໂອນ',
    shippingToPrefix: 'ຈັດສົ່ງໄປ',
    editAddressBtn: 'ປ່ຽນທີ່ຢູ່',
    subtotalLabel: 'ຄ່າສິນຄ້າ',
    discount15Label: 'ສ່ວນຫຼຸດສະມາຊິກໃໝ່ 15% (WELCOME15)',
    shippingFeeLabel: 'ຄ່າຂົນສົ່ງ',
    freeLabel: 'ຟຣີ',
    netTotalLabel: 'ຍອດທີ່ຕ້ອງໂອນ',
    payCreateQrBtn: 'ສ້າງ QR ຊຳລະເງິນ',
    payEnterAddressBtn: 'ໃສ່ທີ່ຢູ່ຈັດສົ່ງກ່ອນຊຳລະ',
    createQrBtn: 'ສ້າງ QR ຊຳລະເງິນ',
    waitingBankNotice: 'ລໍຖ້າຮ້ານກວດສອບຍອດໂອນ',
    paidRedirectNotice: 'ຢືນຢັນຍອດແລ້ວ · ກຳລັງພາໄປໜ້າຕິດຕາມອໍເດີ້...',
    testCallbackBtn: 'ທົດສອບຢືນຢັນຍອດໂອນ',
    notificationsHeaderKicker: 'ຂ່າວສານ ແລະ ອໍເດີ້ຂອງທ່ານ',
    notificationsHeaderTitle: 'ແຈ້ງເຕືອນຂອງຂ້ອຍ',
    ordersTrackingKicker: 'ອັບເດດສະຖານະພັດສະດຸລ່າສຸດ',
    ordersTrackingTitle: 'ຕິດຕາມຄຳສັ່ງຊື້ ແລະ ການຈັດສົ່ງ',
    noOrdersYet: 'ຍັງບໍ່ມີຄຳສັ່ງຊື້ ຫຼັງຈາກສັ່ງ ແລະ ໂອນເງິນແລ້ວຈະຂຶ້ນຢູ່ໜ້ານີ້',
    orderNumberLabel: 'ເລກອໍເດີ້',
    totalPaidLabel: 'ຍອດໂອນທັງໝົດ',
    orderDetailsTitle: 'ລາຍການສິນຄ້າ ແລະ ທີ່ຢູ່ຈັດສົ່ງ',
    recipientLabel: 'ຜູ້ຮັບ',
    addressLabel: 'ທີ່ຢູ່',
    branchLabel: 'ສາຂາຂົນສົ່ງ',
    profileKicker: 'ບັນຊີ ແລະ ທີ່ຢູ່ຮັບເຄື່ອງ',
    profileTitle: 'ຂໍ້ມູນສ່ວນຕົວ ແລະ ທີ່ຢູ່ຈັດສົ່ງ',
    addAddressBtn: 'ເພີ່ມທີ່ຢູ່ໃໝ່',
    logoutBtn: 'ອອກຈາກລະບົບ',
    noAddressesSaved: 'ຍັງບໍ່ໄດ້ບັນທຶກທີ່ຢູ່ຈັດສົ່ງ',
    adminConsoleTitle: 'ລະບົບຈັດການຮ້ານຄ້າ',
    adminConsoleSubtitle: 'ຈັດການອໍເດີ້, ຮ້ານຄ້າ, ສິນຄ້າ, ບັນຊີຮັບເງິນ ແລະ ການເຊື່ອມຕໍ່ Google Sheets',
    supportKicker: 'ທີມງານ Mini Shop',
    supportTitle: 'ຕິດຕໍ່ສູນບໍລິການ',
    supportDesc: 'ມີບັນຫາເລື່ອງອໍເດີ້ ຫຼື ການໂອນເງິນ ສາມາດແຊັດຖາມທີມງານໄດ້ໂດຍກົງ',
    contactChannelsTitle: 'ຊ່ອງທາງຕິດຕໍ່ອື່ນໆ',
    contactChannelsDesc: 'ທັກຫາທີມງານຜ່ານ WhatsApp ຫຼື Facebook ໄດ້ເລີຍ',
    chatWhatsapp: 'ແຊັດ WhatsApp',
    openFacebook: 'ເປີດ Facebook',
    termsKicker: 'ຂໍ້ຕົກລົງຂອງຮ້ານ',
    termsTitle: 'ເງື່ອນໄຂການໃຫ້ບໍລິການ',
    termsPlaceholderTitle: 'ເງື່ອນໄຂການໃຫ້ບໍລິການ',
    termsPlaceholderDesc: 'ຂໍ້ກຳນົດການສັ່ງຊື້, ການຊຳລະເງິນ ແລະ ການດູແລຂໍ້ມູນລູກຄ້າຂອງ Mini Shop.',
    scanModalTitle: 'ຄົ້ນຫາສິນຄ້າຈາກຮູບ',
    scanModalSubtitle: 'ຖ່າຍຮູບ ຫຼື ເລືອກຮູບຈາກເຄື່ອງ ເພື່ອຊອກຫາສິນຄ້າທີ່ຄ້າຍຄືກັນ',
    takePhotoBtn: 'ຖ່າຍຮູບ',
    chooseGalleryBtn: 'ເລືອກຮູບຈາກເຄື່ອງ',
    analyzingImage: 'ກຳລັງຊອກຫາສິນຄ້າທີ່ໃກ້ຄຽງ...',
    matchedProductsTitle: 'ສິນຄ້າທີ່ໃກ້ຄຽງໃນຮ້ານ',
    similarityLabel: 'ໃກ້ຄຽງ',
    noScanMatch: 'ຍັງບໍ່ພົບສິນຄ້າທີ່ຄ້າຍຄືຮູບນີ້ ລອງຖ່າຍໃໝ່ ຫຼື ເລືອກຮູບທີ່ແຈ້ງຂຶ້ນ',
    changeAvatarBtn: 'ປ່ຽນຮູບໂປຣໄຟລ໌',
    uploadAvatarBtn: 'ອັບໂຫຼດຮູບ',
    changeFrameBtn: 'ປ່ຽນກອບຮູບ',
    framePickerTitle: 'ເລືອກສີກອບໂປຣໄຟລ໌',
    framePickerSubtitle: 'ເລືອກສີທີ່ມັກແລ້ວກົດຢືນຢັນ',
    confirmFrameBtn: 'ບັນທຶກກອບຮູບ',
    viewLargeAvatarHint: 'ແຕະທີ່ຮູບເພື່ອຂະຫຍາຍ ຫຼື ປ່ຽນຮູບ/ກອບ',
    largeAvatarTitle: 'ຮູບໂປຣໄຟລ໌ ແລະ ກອບຮູບ',
    editNameBtn: 'ແກ້ໄຂຊື່-ນາມສະກຸນ',
    firstNameLabel: 'ຊື່ແທ້',
    lastNameLabel: 'ນາມສະກຸນ',
    saveNameBtn: 'ບັນທຶກຊື່ໃໝ່',
    changePhoneBtn: 'ປ່ຽນເບີໂທ',
    changePhoneTitle: 'ປ່ຽນເບີໂທລະສັບໃໝ່',
    currentPhoneLabel: 'ເບີໂທເກົ່າທີ່ໃຊ້ຢູ່',
    confirmPasswordLabel: 'ລະຫັດຜ່ານປັດຈຸບັນ *',
    confirmPasswordPlaceholder: 'ປ້ອນລະຫັດຜ່ານທີ່ໃຊ້ເຂົ້າລະບົບ',
    sendOtpToOldPhoneBtn: 'ຢືນຢັນລະຫັດຜ່ານ',
    otpSentToOldPhonePrefix: 'ສົ່ງ OTP ໄປທີ່ເບີເກົ່າແລ້ວ',
    testOtpCodeLabel: 'ລະຫັດ OTP',
    enterOtpLabel: 'ປ້ອນລະຫັດ OTP 6 ຫຼັກ *',
    verifyOtpBtn: 'ຢືນຢັນ OTP',
    newPhoneLabel: 'ເບີໂທໃໝ່ *',
    newPhonePlaceholder: '020xxxxxxxx',
    saveNewPhoneBtn: 'ບັນທຶກເບີໂທໃໝ່',
    wrongPasswordError: 'ລະຫັດຜ່ານບໍ່ຖືກ ລອງພິມໃໝ່ອີກຄັ້ງ',
    wrongOtpError: 'ລະຫັດ OTP ບໍ່ຖືກ ກວດເບິ່ງຂໍ້ຄວາມ SMS ອີກຄັ້ງ',
    invalidPhoneError: 'ໃສ່ເບີໂທໃໝ່ໃຫ້ຄົບຢ່າງໜ້ອຍ 8 ຕົວເລກ',
    samePhoneError: 'ເບີໂທໃໝ່ຕ້ອງຕ່າງຈາກເບີເກົ່າ',
    duplicatePhoneError: 'ເບີໂທນີ້ມີບັນຊີອື່ນໃຊ້ແລ້ວ',
    resendOtpInPrefix: 'ຂໍ OTP ໃໝ່ໄດ້ໃນ',
    secondsUnit: 'ວິ',
    resendOtpBtn: 'ສົ່ງ OTP ອີກຄັ້ງ',
    provinceLabel: 'ແຂວງ *',
    shippingBranchLabel: 'ຂົນສົ່ງ *',
    saveLocationBtn: 'ບັນທຶກທີ່ຢູ່ຈັດສົ່ງ',
    cancelBtn: 'ຍົກເລີກ',
    addLocationTitle: 'ເພີ່ມທີ່ຢູ່ ແລະ ສາຂາຂົນສົ່ງ (ເກັບໄດ້ສູງສຸດ 10 ແຫ່ງ)',
    emptyLocationsHint: 'ຍັງບໍ່ມີທີ່ຢູ່ຂົນສົ່ງ ກົດເພີ່ມເພື່ອເລືອກບໍລິສັດຂົນສົ່ງ ແລະ ສາຂາໃກ້ບ້ານ',
    shippingFlowTitle: 'ເລືອກຂົນສົ່ງ ແລະ ສາຂາຮັບເຄື່ອງ',
    stepSelectCarrier: '1. ເລືອກບໍລິສັດຂົນສົ່ງ *',
    stepSelectProvince: '2. ເລືອກແຂວງ *',
    stepSelectDistrict: '3. ເລືອກເມືອງ *',
    stepEnterBranch: '4. ພິມຊື່ສາຂາທີ່ສະດວກໄປຮັບ *',
    branchPlaceholder: 'ເຊັ່ນ ສາຂາໂພນຕ້ອງ, ດົງໂດກ, ຕະຫຼາດເຊົ້າ...',
    confirmShippingBtn: 'ບັນທຶກຂໍ້ມູນຂົນສົ່ງ',
    districtLabel: 'ເມືອງ',
    branchNameLabel: 'ສາຂາ',
    districtsUnit: 'ເມືອງ',
    walletTitle: 'ບັນຊີທະນາຄານຂອງຂ້ອຍ',
    walletSubtitle: 'ຜູກບັນຊີໄວ້ສຳລັບຊຳລະເງິນ (BCEL One, LDB, JDB, INDOCHINA)',
    addPaymentMethodBtn: 'ເພີ່ມບັນຊີທະນາຄານ',
    selectBankLabel: 'ເລືອກທະນາຄານ *',
    realBankInfoNote: 'ໃສ່ຊື່ ແລະ ເລກບັນຊີຕົງຕາມໜ້າບັນຊີແທ້ຂອງທ່ານ',
    bankAccountNameLabel: 'ຊື່ບັນຊີ (ຕົວໜັງສືເທົ່ານັ້ນ) *',
    bankAccountNamePlaceholder: 'ເຊັ່ນ SOMPHONE KEOMANY',
    bankAccountNameNumberError: 'ຊື່ບັນຊີຕ້ອງເປັນຕົວໜັງສືເທົ່ານັ້ນ ບໍ່ໃສ່ຕົວເລກ',
    bankAccountNumberLabel: 'ເລກບັນຊີ (ຕົວເລກເທົ່ານັ້ນ) *',
    bankAccountNumberPlaceholder: 'ເຊັ່ນ 010120001234567001',
    bankAccountNumberTextError: 'ເລກບັນຊີຕ້ອງເປັນຕົວເລກເທົ່ານັ້ນ',
    bankAccountNumberLengthError: 'ໃສ່ເລກບັນຊີຢ່າງໜ້ອຍ 6 ຕົວເລກ',
    verifyAccountPasswordLabel: 'ໃສ່ລະຫັດຜ່ານເພື່ອຢືນຢັນ *',
    verifyPasswordBtn: 'ກວດສອບລະຫັດຜ່ານ',
    passwordVerifiedOk: 'ລະຫັດຜ່ານຖືກຕ້ອງ ກົດບັນທຶກໄດ້ເລີຍ',
    confirmSaveBankBtn: 'ບັນທຶກບັນຊີ',
    emptyWalletHint: 'ຍັງບໍ່ໄດ້ຜູກບັນຊີທະນາຄານ ກົດປຸ່ມດ້ານເທິງເພື່ອເພີ່ມບັນຊີ',
    selectAllItems: 'ເລືອກທັງໝົດ',
    selectedItemsLabel: 'ເລືອກໄວ້',
    selectItemToPayHint: 'ກະລຸນາຕິກເລືອກສິນຄ້າຢ່າງໜ້ອຍ 1 ລາຍການກ່ອນຊຳລະ',
    systemFeeLabel: 'ຄ່າບໍລິການລະບົບ',
    systemFeeRateHint: '₭1,000 / ຊິ້ນ',
    shippingSizeFeeLabel: 'ຄ່າຂົນສົ່ງ (ຄິດຕາມຂະໜາດພັດສະດຸ)',
    shippingSizeRateHint: 'S ₭7,000 · M ₭10,000 · L+ ₭15,000',
    grandTotalLabel: 'ຍອດລວມທັງໝົດ',
    paySelectedBtn: 'ໄປໜ້າຊຳລະເງິນ',
    confirmAddressStepTitle: 'ກວດສອບທີ່ຢູ່ຈັດສົ່ງ',
    confirmAddressNextBtn: 'ໃຊ້ທີ່ຢູ່ນີ້ · ໄປເລືອກທະນາຄານ',
    selectBankStepTitle: 'ເລືອກທະນາຄານທີ່ຈະໂອນ',
    selectBankStepSubtitle: 'ເລືອກທະນາຄານທີ່ສະດວກ ເພື່ອສະແດງ QR ໂອນເງິນ',
    linkedAccountBadge: 'ຜູກໄວ້ແລ້ວ',
    confirmBankShowQrBtn: 'ສະແດງ QR ໂອນເງິນ',
    sampleQrBadge: 'QR Code ສຳລັບໂອນເງິນ',
    sampleQrNote: 'ສະແກນ QR ນີ້ຕາມຍອດທີ່ລະບຸ ແລ້ວແນບສະລິບໃນແຖບຖັດໄປ',
    sizeLabel: 'ຂະໜາດ',
    qtyLabel: 'ຈຳນວນ',
    soldCountPrefix: 'ຂາຍແລ້ວ',
    reviewsSectionTitle: 'ຣີວິວຈາກຜູ້ຊື້',
    reviewsUnit: 'ຣີວິວ',
    verifiedBuyerBadge: 'ຊື້ຈິງ',
    writeReviewTitle: 'ຂຽນຣີວິວສິນຄ້ານີ້',
    writeReviewPlaceholder: 'ເລົ່າປະສົບການຫຼັງໄດ້ຮັບເຄື່ອງເຊັ່ນ ຄຸນນະພາບ, ຂະໜາດ ຫຼື ການຫຸ້ມຫໍ່...',
    submitReviewBtn: 'ໂພສຣີວິວ',
    storeLabel: 'ຮ້ານຄ້າ',
    deleteItemBtn: 'ລຶບ',
    qrTabLabel: 'QR ໂອນເງິນ',
    attachProofTabLabel: 'ແນບສະລິບໂອນ',
    oneTimeScanBadge: 'ໃຊ້ໄດ້ຄັ້ງດຽວ · ພາຍໃນ 5 ນາທີ',
    qrTimeRemainingLabel: 'ເຫຼືອເວລາ',
    qrExpiredTitle: 'QR ນີ້ໝົດເວລາແລ້ວ (ຄົບ 5 ນາທີ)',
    qrExpiredDesc: 'QR ແຕ່ລະຄັ້ງໃຊ້ໄດ້ 5 ນາທີເພື່ອຄວາມປອດໄພ — ກົດສ້າງ QR ໃໝ່ເພື່ອຊຳລະຕໍ່ໄດ້ເລີຍ',
    retryPaymentBtn: 'ສ້າງ QR ຊຳລະໃໝ່',
    uploadSlipTitle: 'ແນບຮູບສະລິບໂອນເງິນ',
    uploadSlipHint: 'ແຕະເພື່ອເລືອກຮູບສະລິບຈາກເຄື່ອງ',
    slipNoteLabel: 'ໝາຍເຫດ / ເລກອ້າງອີງ (ຖ້າມີ)',
    submitSlipBtn: 'ສົ່ງສະລິບໃຫ້ຮ້ານກວດສອບ',
    slipRequiredError: 'ກະລຸນາແນບຮູບສະລິບໂອນເງິນກ່ອນກົດສົ່ງ',
    attachedProofLabel: 'ສະລິບທີ່ແນບໄວ້',
    cancelPaymentBtn: 'ຍົກເລີກລາຍການນີ້',
    storeReceiptTitle: 'ໃບບິນຮັບເງິນ · Mini Shop',
    viewReceiptBtn: 'ເບິ່ງໃບບິນ',
    printReceiptBtn: 'ພິມ / ບັນທຶກໃບບິນ',
    paidAtLabel: 'ເວລາໂອນສຳເລັດ',
    billNumberLabel: 'ເລກທີບິນ',
    shippingCarrierLabel: 'ບໍລິສັດຂົນສົ່ງ',
    customerPhoneLabel: 'ລູກຄ້າ / ເບີໂທ',
    receiptVerifiedNote: 'ໃບບິນອອກໂດຍລະບົບ Mini Shop ໃຊ້ເປັນຫຼັກຖານອ້າງອີງການສັ່ງຊື້ໄດ້ທັນທີ',
    goToTrackingBtn: 'ເບິ່ງສະຖານະອໍເດີ້',
    backToTopLabel: 'ຂຶ້ນເທິງສຸດ',
    tabCart: 'ກະຕ່າ',
    tabPayment: 'ການຊຳລະເງິນ',
    tabPacking: 'ການແພັກຂອງ',
    tabShipping: 'ຢູ່ໃນການຈັດສົ່ງ',
    tabHistory: 'ປະຫວັດສັ່ງຊື້',
    statusPendingPayment: 'ລໍຖ້າການຊຳລະ',
    statusPaidSuccess: 'ຊຳລະສຳເລັດ',
    statusPackingSub: 'ກຳລັງແພັກສິນຄ້າ',
    statusInDelivery: 'ຢູ່ໃນການຈັດສົ່ງ',
    statusDeliveredSuccess: 'ການຈັດສົ່ງສຳເລັດ',
    confirmReceivedBtn: 'ໄດ້ຮັບສິນຄ້າແລ້ວ',
    continuePayBtn: 'ຊຳລະເງິນຕອນນີ້',
    advanceToPackingBtn: 'ສົ່ງເຂົ້າຂັ້ນຕອນແພັກຂອງ',
    advanceToShippingBtn: 'ສົ່ງມອບໃຫ້ຂົນສົ່ງ',
    rateAndReviewTitle: 'ໃຫ້ຄະແນນດາວ ແລະ ຣີວິວສິນຄ້າ',
    reviewPlaceholder: 'ຂຽນຄວາມຄິດເຫັນກ່ຽວກັບສິນຄ້າ ແລະ ການຈັດສົ່ງ...',
    reviewedBadge: 'ຣີວິວແລ້ວ',
    historyFilterFrom: 'ແຕ່ວັນທີ',
    historyFilterTo: 'ຫາວັນທີ',
    historyFilterAll: 'ທັງໝົດ',
    historyFilterToday: 'ມື້ນີ້',
    historyFilter7Days: '7 ມື້',
    historyFilter30Days: '30 ມື້',
    historyClearFilter: 'ລ້າງຕົວກອງ',
    emptyPaymentTab: 'ຍັງບໍ່ມີລາຍການຊຳລະເງິນ',
    emptyPackingTab: 'ຍັງບໍ່ມີສິນຄ້າທີ່ກຳລັງແພັກ',
    emptyShippingTab: 'ຍັງບໍ່ມີສິນຄ້າທີ່ຢູ່ໃນການຈັດສົ່ງ',
    emptyHistoryTab: 'ຍັງບໍ່ມີປະຫວັດການສັ່ງຊື້',
    deliveredAtLabel: 'ໄດ້ຮັບສິນຄ້າເມື່ອ',
    orderTimeLabel: 'ເວລາສັ່ງຊື້',
    viewBillDetailsBtn: 'ເບິ່ງລາຍລະອຽດ & ບິນ',
    hideDetailsBtn: 'ຊ່ອນລາຍລະອຽດ',
    categories: {
      all: 'ທັງໝົດ',
      clothing: 'ເສື້ອຜ້າ ແລະ ແຟຊັນ',
      drinkware: 'ຈອກ ແລະ ກະຕຸກນ້ຳ',
      'audio-tech': 'ສຽງ ແລະ ໂຕະເຮັດວຽກ',
      bags: 'ກະເປົາ ແລະ ຈັດລະບຽບ',
      'home-living': 'ເຄື່ອງໃຊ້ & ຕົກແຕ່ງເຮືອນ',
    },
    colors: {
      sky: 'ສີຟ້າອ່ອນ',
      black: 'ສີດຳ',
      red: 'ສີແດງ',
      white: 'ສີຂາວ',
      mint: 'ສີຂຽວມິ້ນ',
    },
    orderSteps: [
      'ຮ້ານຄ້າຮັບອໍເດີ້ແລ້ວ',
      'ກຳລັງກຽມອໍເດີ້',
      'ຝາກອໍເດີ້ແລ້ວ',
      'ກຳລັງຢູ່ໃນການຈັດສົ່ງ',
      'ອໍເດີ້ເຖິງປາຍທາງແລ້ວ',
    ],
  },
  th: {
    welcomeUser: 'ยินดีต้อนรับ',
    backBtn: 'ย้อนกลับ',
    openMenuAria: 'เปิดเมนูด้านข้าง',
    menuDrawerTitle: 'เมนูผู้ใช้',
    menuProfile: 'โปรไฟล์',
    menuNotifications: 'การแจ้งเตือน',
    menuSupport: 'ติดต่อศูนย์บริการ',
    menuChangeLanguage: 'เปลี่ยนภาษาและสกุลเงิน',
    menuTerms: 'เงื่อนไขการให้บริการ',
    menuSwitchAccount: 'การสลับบัญชี',
    menuLogout: 'ออกจากระบบ',
    menuHalfHint: 'เลือกภาษาที่ต้องการ (4 ภาษา)',
    searchPlaceholder: 'ค้นหาชื่อสินค้า เครื่องใช้ หรือเสื้อผ้า...',
    searchBtn: 'ค้นหา',
    scanBtn: 'สแกนรูป',
    noSearchMatch: 'ไม่พบสินค้าที่ตรงกับ',
    tryImageScan: 'ลองสแกนรูปสินค้าที่ใกล้เคียงแทน',
    seeAllSearchResults: 'ดูผลการค้นหาทั้งหมดในหน้าสินค้า',
    promoSlide1Badge: 'โปรโมชั่นสมาชิกใหม่ · ลด 15%',
    promoSlide1Title: 'รับคูปองส่วนลดทันที 15%',
    promoSlide2BadgePrefix: 'โปรโมชั่นลด',
    promoSlide3Badge: 'โปรโมชั่น ซื้อ 1 แถม 1 สุดคุ้ม',
    claimCouponBtn: 'เก็บโค้ดเลย',
    couponClaimedBtn: 'เก็บโค้ดแล้ว · WELCOME15',
    couponUsedBtn: 'ใช้คูปอง WELCOME15 แล้ว',
    viewPromoBtn: 'ดูโปรโมชั่น',
    addToCartBtn: 'ใส่ตะกร้า',
    buyNowBtn: 'ชำระเงิน',
    colAll: 'ทั้งหมด',
    colPromo: 'โปรโมชั่น',
    colBestSeller: 'สินค้ายอดขายดี',
    colTrending: 'สินค้ายอดฮิต',
    colNewArrival: 'สินค้ามาใหม่',
    homeCatalogTitle: 'สินค้าทั้งหมด (เครื่องใช้ & เสื้อผ้า)',
    homeCatalogSubtitle: 'รวมสินค้ากว่า 100 รายการ กดเลือกสีและขนาดได้ตามต้องการ',
    seeAllBtn: 'ตัวกรองหมวดหมู่',
    catalogKicker: 'หน้าต่างช้อปปิ้ง Mini Shop',
    catalogHeading: 'เลือกซื้อสินค้าหลากหลายรายการ',
    foundItemsPrefix: 'พบ',
    showingItemsPrefix: 'แสดง',
    itemsUnit: 'รายการ',
    loadMoreBtn: 'โหลดสินค้าเพิ่มเติม',
    noCatalogResultsTitle: 'ไม่พบสินค้าที่ตรงกับคำค้นหา',
    noCatalogResultsSubtitle: 'ลองเปลี่ยนคำค้นหา หรือเลือกหมวดหมู่ทั้งหมด',
    showAllProductsBtn: 'แสดงสินค้าทั้งหมด',
    outOfStock: 'สินค้าหมด',
    inStockPrefix: 'คงเหลือ',
    colorsUnit: 'สี',
    sizesUnit: 'ขนาด',
    bogoBadge: '1 แถม 1',
    bogoPromoLabel: 'โปรโมชั่นพิเศษ ซื้อ 1 แถม 1 (รับสินค้า 2 ชิ้น)',
    chooseColor: 'เลือกสีสินค้า',
    chooseSize: 'เลือกขนาด',
    sizeMainPrice: 'ราคาหลัก',
    quantityLabel: 'จำนวน',
    tapPreviewHint: 'แตะเลือกสีหรือขนาด เพื่อดูตัวสินค้าเปลี่ยนสีและขนาดจริงทันที',
    promoLabel: 'โปรโมชั่น',
    sizeVisualLabel: 'ขนาด',
    myCartTitle: 'ตะกร้าของฉัน',
    shippingPaymentTitle: 'ที่อยู่จัดส่งและชำระเงิน',
    scanQrTitle: 'สแกน QR ชำระเงิน',
    emptyCartTitle: 'ยังไม่มีสินค้าในตะกร้า',
    emptyCartSubtitle: 'เลือกชมสินค้าเครื่องใช้และเสื้อผ้าที่เราคัดสรรมาได้เลย',
    browseProductsBtn: 'ไปเลือกสินค้า',
    choosePaymentChannel: 'เลือกช่องทางชำระเงิน (ธนาคาร)',
    shippingToPrefix: 'จัดส่ง',
    editAddressBtn: 'แก้ไขที่อยู่',
    subtotalLabel: 'ยอดรวมสินค้า',
    discount15Label: 'ส่วนลดสมาชิกใหม่ 15% (WELCOME15)',
    shippingFeeLabel: 'ค่าจัดส่ง',
    freeLabel: 'ฟรี',
    netTotalLabel: 'ยอดสุทธิ',
    payCreateQrBtn: 'ชำระเงิน (สร้าง QR)',
    payEnterAddressBtn: 'ชำระเงิน · ใส่ที่อยู่จัดส่ง',
    createQrBtn: 'สร้าง QR ชำระเงิน',
    waitingBankNotice: 'รอธนาคารตรวจสอบยอดเงินอัตโนมัติ',
    paidRedirectNotice: 'ธนาคารได้รับยอดเงินแล้ว · กำลังพาไปหน้าติดตามออเดอร์...',
    testCallbackBtn: 'ทดสอบธนาคารได้รับยอดเงินแล้ว (Test Callback)',
    notificationsHeaderKicker: 'การแจ้งเตือนและข้อเสนอพิเศษ',
    notificationsHeaderTitle: 'การแจ้งเตือนของฉัน',
    ordersTrackingKicker: 'ติดตามสถานะสินค้าแบบ Real-Time',
    ordersTrackingTitle: 'ติดตามคำสั่งซื้อและการจัดส่ง',
    noOrdersYet: 'ยังไม่มีเลขออเดอร์สำหรับติดตาม เมื่อสั่งซื้อและชำระเงินสำเร็จจะแสดงที่นี่',
    orderNumberLabel: 'เลขออเดอร์ของคุณ',
    totalPaidLabel: 'ยอดชำระทั้งหมด',
    orderDetailsTitle: 'รายละเอียดสินค้าและที่อยู่จัดส่ง',
    recipientLabel: 'ผู้รับ',
    addressLabel: 'ที่อยู่',
    branchLabel: 'สาขาขนส่ง',
    profileKicker: 'บัญชีและสถานที่จัดส่ง',
    profileTitle: 'ข้อมูลสมาชิกและที่อยู่จัดส่ง',
    addAddressBtn: 'เพิ่มที่อยู่ใหม่',
    logoutBtn: 'ออกจากระบบ',
    noAddressesSaved: 'ยังไม่มีที่อยู่จัดส่งที่บันทึกไว้',
    adminConsoleTitle: 'ระบบหลังบ้านร้านค้า (Admin & Google Sheets)',
    adminConsoleSubtitle: 'จัดการบัญชีธนาคาร ตรวจสอบยอดเงิน สต็อกสินค้า และซิงก์ Google Sheets / Gmail',
    supportKicker: 'ศูนย์ช่วยเหลือลูกค้า Mini Shop',
    supportTitle: 'ติดต่อศูนย์บริการ',
    supportDesc: 'ติดต่อสอบถามสถานะคำสั่งซื้อ หรือขอความช่วยเหลือจากทีมงานได้โดยตรงผ่านช่องทางด้านล่าง',
    contactChannelsTitle: 'ช่องทางการติดต่อเพิ่มเติม',
    contactChannelsDesc: 'สามารถติดต่อทีมงานผ่าน WhatsApp หรือ Facebook ได้เลย',
    chatWhatsapp: 'แชท WhatsApp',
    openFacebook: 'เปิด Facebook',
    termsKicker: 'ข้อกำหนดและนโยบายร้านค้า',
    termsTitle: 'เงื่อนไขการให้บริการ',
    termsPlaceholderTitle: 'หน้าเงื่อนไขการให้บริการ (กำลังเตรียมเนื้อหา)',
    termsPlaceholderDesc: 'ส่วนนี้เตรียมไว้สำหรับเงื่อนไขการให้บริการ นโยบายการคืนสินค้า และความเป็นส่วนตัวของ Mini Shop ซึ่งจะอัปเดตเพิ่มเติมในภายหลัง',
    scanModalTitle: 'สแกนรูปค้นหาสินค้าที่ใกล้เคียง',
    scanModalSubtitle: 'อัปโหลดรูปหรือถ่ายรูปสินค้า เพื่อค้นหาสินค้าที่คล้ายกันในร้าน',
    takePhotoBtn: 'ถ่ายรูปด้วยกล้อง',
    chooseGalleryBtn: 'เลือกรูปภาพจากเครื่อง',
    analyzingImage: 'กำลังวิเคราะห์รูปและค้นหาสินค้าที่ใกล้เคียง...',
    matchedProductsTitle: 'สินค้าที่ใกล้เคียงในร้าน',
    similarityLabel: 'ใกล้เคียง',
    noScanMatch: 'ไม่พบสินค้าที่ใกล้เคียงกับรูปนี้ในร้าน ลองถ่ายหรือเลือกรูปใหม่อีกครั้ง',
    changeAvatarBtn: 'เปลี่ยนรูปโปรไฟล์',
    uploadAvatarBtn: 'อัปโหลดรูปโปรไฟล์',
    changeFrameBtn: 'เปลี่ยนกรอบรูป',
    framePickerTitle: 'เลือกสีกรอบรูปโปรไฟล์',
    framePickerSubtitle: 'เลือกสีมาตรฐานสากลที่ต้องการ แล้วกดยืนยัน',
    confirmFrameBtn: 'ยืนยันกรอบรูป',
    viewLargeAvatarHint: 'แตะที่รูปเพื่อดูขนาดใหญ่ หรือเปลี่ยนรูป/กรอบรูป',
    largeAvatarTitle: 'รูปโปรไฟล์และกรอบรูป',
    editNameBtn: 'แก้ไขชื่อและนามสกุล',
    firstNameLabel: 'ชื่อจริง',
    lastNameLabel: 'นามสกุล',
    saveNameBtn: 'บันทึกชื่อใหม่',
    changePhoneBtn: 'เปลี่ยนเบอร์โทร',
    changePhoneTitle: 'เปลี่ยนเบอร์โทรศัพท์ใหม่',
    currentPhoneLabel: 'เบอร์โทรเดิมที่ลงทะเบียนไว้',
    confirmPasswordLabel: 'ยืนยันรหัสผ่านบัญชี *',
    confirmPasswordPlaceholder: 'กรอกรหัสผ่านที่ใช้เข้าสู่ระบบ',
    sendOtpToOldPhoneBtn: 'ยืนยันรหัสผ่าน',
    otpSentToOldPhonePrefix: 'ส่งรหัส OTP เข้าเบอร์เดิม',
    testOtpCodeLabel: 'รหัส OTP ทดสอบ',
    enterOtpLabel: 'กรอกรหัส OTP 6 หลัก *',
    verifyOtpBtn: 'ยืนยันรหัส OTP',
    newPhoneLabel: 'เบอร์โทรศัพท์ใหม่ *',
    newPhonePlaceholder: '020xxxxxxxx',
    saveNewPhoneBtn: 'บันทึกเบอร์โทรใหม่',
    wrongPasswordError: 'รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง',
    wrongOtpError: 'รหัส OTP ไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง',
    invalidPhoneError: 'กรุณากรอกเบอร์โทรใหม่ให้ถูกต้อง (อย่างน้อย 8 หลัก)',
    samePhoneError: 'เบอร์โทรใหม่ต้องไม่ซ้ำกับเบอร์โทรเดิม',
    duplicatePhoneError: 'เบอร์โทรนี้ถูกใช้ลงทะเบียนกับบัญชีอื่นแล้ว',
    resendOtpInPrefix: 'ส่ง OTP ใหม่ได้ใน',
    secondsUnit: 'วิ',
    resendOtpBtn: 'ส่งรหัส OTP ใหม่',
    provinceLabel: 'เลือกจังหวัด *',
    shippingBranchLabel: 'เลือกขนส่ง *',
    saveLocationBtn: 'บันทึกสถานที่จัดส่ง',
    cancelBtn: 'ยกเลิก',
    addLocationTitle: 'เลือกจังหวัดและขนส่งที่ต้องการจัดส่ง (1–10 รายการ)',
    emptyLocationsHint: 'ยังไม่มีข้อมูลขนส่งที่บันทึกไว้ กดเพิ่มเพื่อเลือกขนส่ง จังหวัด เมือง และสาขา',
    shippingFlowTitle: 'เลือกขนส่งและสถานที่รับสินค้า',
    stepSelectCarrier: '1. เลือกบริษัทขนส่ง *',
    stepSelectProvince: '2. เลือกจังหวัด *',
    stepSelectDistrict: '3. เลือกเมือง *',
    stepEnterBranch: '4. เขียนชื่อสาขาที่จะให้จัดส่ง *',
    branchPlaceholder: 'เช่น สาขาโพนต้อง, สาขาดงโดก, สาขาหลัก...',
    confirmShippingBtn: 'ยืนยันข้อมูลขนส่ง',
    districtLabel: 'เมือง',
    branchNameLabel: 'สาขา',
    districtsUnit: 'เมือง',
    walletTitle: 'กระเป๋าสตางค์และช่องทางการชำระเงิน',
    walletSubtitle: 'เพิ่มบัญชีธนาคารของคุณ (BCEL One, LDB, JDB, INDOCHINA)',
    addPaymentMethodBtn: 'เพิ่มการชำระเงิน',
    selectBankLabel: 'เลือกธนาคารที่ต้องการเพิ่ม *',
    realBankInfoNote: 'หมายเหตุ: ชื่อบัญชีและเลขบัญชีต้องตรงกับข้อมูลของจริง',
    bankAccountNameLabel: 'ชื่อบัญชีธนาคาร (ตัวอักษรเท่านั้น) *',
    bankAccountNamePlaceholder: 'เช่น SOMPHONE KEOMANY',
    bankAccountNameNumberError: 'ชื่อบัญชีต้องใส่เฉพาะตัวอักษรเท่านั้น ห้ามใส่ตัวเลข',
    bankAccountNumberLabel: 'เลขบัญชีธนาคาร (ตัวเลขเท่านั้น) *',
    bankAccountNumberPlaceholder: 'เช่น 010120001234567001',
    bankAccountNumberTextError: 'เลขบัญชีต้องใส่เฉพาะตัวเลขเท่านั้น ห้ามใส่ตัวอักษร',
    bankAccountNumberLengthError: 'กรุณากรอกเลขบัญชีอย่างน้อย 6 หลัก',
    verifyAccountPasswordLabel: 'ยืนยันรหัสผ่านบัญชีที่เข้าสู่ระบบ *',
    verifyPasswordBtn: 'ยืนยันรหัสผ่าน',
    passwordVerifiedOk: 'ยืนยันรหัสผ่านสำเร็จถูกต้อง สามารถกดยืนยันบันทึกได้',
    confirmSaveBankBtn: 'ยืนยันบันทึก',
    emptyWalletHint: 'ยังไม่มีบัญชีธนาคารที่เพิ่มไว้ กดเพิ่มการชำระเงินเพื่อบันทึกบัญชี',
    selectAllItems: 'เลือกทั้งหมด',
    selectedItemsLabel: 'เลือกชำระแล้ว',
    selectItemToPayHint: 'กรุณาติ๊กเลือกสินค้าที่ต้องการชำระอย่างน้อย 1 รายการ',
    systemFeeLabel: 'ค่าระบบ',
    systemFeeRateHint: '₭1,000 / ชิ้น',
    shippingSizeFeeLabel: 'ค่าจัดส่ง (คำนวณตามขนาดอัตโนมัติ)',
    shippingSizeRateHint: 'ไซซ์ S ₭7,000 · M ₭10,000 · L ขึ้นไป ₭15,000',
    grandTotalLabel: 'ยอดรวมทั้งหมด',
    paySelectedBtn: 'ชำระเงิน',
    confirmAddressStepTitle: 'เลือกและยืนยันสถานที่จัดส่ง',
    confirmAddressNextBtn: 'ยืนยันที่อยู่จัดส่ง',
    selectBankStepTitle: 'เลือกธนาคารสำหรับชำระเงิน',
    selectBankStepSubtitle: 'เลือก 1 ใน 4 ธนาคารเพื่อแสดง QR Code ชำระเงิน',
    linkedAccountBadge: 'ผูกบัญชีแล้ว',
    confirmBankShowQrBtn: 'ยืนยันและแสดง QR Code',
    sampleQrBadge: 'QR Code ตัวอย่างสำหรับชำระเงิน',
    sampleQrNote: 'นี่คือ QR Code จำลองตัวอย่างตามยอดรวมสินค้าที่คุณเลือก',
    sizeLabel: 'ขนาด',
    qtyLabel: 'จำนวน',
    soldCountPrefix: 'ขายแล้ว',
    reviewsSectionTitle: 'รีวิวและคอมเมนต์จากลูกค้า',
    reviewsUnit: 'รีวิว',
    verifiedBuyerBadge: 'ยืนยันการสั่งซื้อ',
    writeReviewTitle: 'เขียนรีวิวสินค้านี้',
    writeReviewPlaceholder: 'พิมพ์ความคิดเห็นหรือฟีดแบ็กของคุณที่นี่...',
    submitReviewBtn: 'ส่งรีวิว',
    storeLabel: 'ร้านค้า',
    deleteItemBtn: 'ลบ',
    qrTabLabel: 'QR ชำระเงิน',
    attachProofTabLabel: 'แนบหลักฐานการโอน',
    oneTimeScanBadge: 'สแกนได้ครั้งเดียว · จับเวลา 5 นาที',
    qrTimeRemainingLabel: 'เหลือเวลา',
    qrExpiredTitle: 'QR Code หมดอายุแล้ว (ครบ 5 นาที)',
    qrExpiredDesc: 'เพื่อความปลอดภัย QR Code นี้ใช้สแกนได้ครั้งเดียวและหมดเวลาแล้ว กรุณากดชำระเงินใหม่อีกครั้ง',
    retryPaymentBtn: 'กดชำระเงินใหม่อีกครั้ง',
    uploadSlipTitle: 'แนบรูปสลิปหลักฐานการโอนเงิน',
    uploadSlipHint: 'กดเพื่อเลือกรูปสลิปการโอนจากเครื่องของคุณ',
    slipNoteLabel: 'หมายเหตุ / เลขอ้างอิงการโอน (ถ้ามี)',
    submitSlipBtn: 'ยืนยันและส่งหลักฐานการชำระเงิน',
    slipRequiredError: 'กรุณาแนบรูปหลักฐานการโอนเงินก่อนกดยืนยัน',
    attachedProofLabel: 'หลักฐานการโอนที่แนบ',
    cancelPaymentBtn: 'ยกเลิกการชำระเงิน',
    storeReceiptTitle: 'ใบเสร็จรับเงินทางการ · Mini Shop',
    viewReceiptBtn: 'ดูบิลใบเสร็จร้านค้า',
    printReceiptBtn: 'พิมพ์ / บันทึกบิล',
    paidAtLabel: 'เวลาชำระเงินเสร็จสิ้น',
    billNumberLabel: 'เลขที่บิลสินค้า (ป้องกันการปลอมแปลง)',
    shippingCarrierLabel: 'บริษัทขนส่ง',
    customerPhoneLabel: 'ลูกค้า / เบอร์ติดต่อ',
    receiptVerifiedNote: 'ใบเสร็จนี้ออกโดยระบบ Mini Shop อัตโนมัติ เลขบิลไม่ซ้ำและไม่สามารถปลอมแปลงได้',
    goToTrackingBtn: 'ดูสถานะติดตามสินค้า',
    backToTopLabel: 'ขึ้นด้านบน',
    tabCart: 'ตะกร้า',
    tabPayment: 'การชำระเงิน',
    tabPacking: 'การแพ็คของ',
    tabShipping: 'อยู่ในการจัดส่ง',
    tabHistory: 'ประวัติการสั่งซื้อ',
    statusPendingPayment: 'รอการชำระ',
    statusPaidSuccess: 'ชำระสำเร็จ',
    statusPackingSub: 'กำลังแพ็คสินค้า',
    statusInDelivery: 'อยู่ในการจัดส่ง',
    statusDeliveredSuccess: 'การจัดส่งสำเร็จ',
    confirmReceivedBtn: 'ได้รับสินค้าแล้ว',
    continuePayBtn: 'ชำระเงินตอนนี้',
    advanceToPackingBtn: 'ส่งเข้าขั้นตอนแพ็คของ',
    advanceToShippingBtn: 'ส่งมอบให้ขนส่ง',
    rateAndReviewTitle: 'ให้คะแนนดาวและรีวิวสินค้า',
    reviewPlaceholder: 'เขียนความคิดเห็นเกี่ยวกับสินค้าและการจัดส่ง...',
    reviewedBadge: 'รีวิวแล้ว',
    historyFilterFrom: 'ตั้งแต่วันที่',
    historyFilterTo: 'ถึงวันที่',
    historyFilterAll: 'ทั้งหมด',
    historyFilterToday: 'วันนี้',
    historyFilter7Days: '7 วัน',
    historyFilter30Days: '30 วัน',
    historyClearFilter: 'ล้างตัวกรอง',
    emptyPaymentTab: 'ยังไม่มีรายการชำระเงิน',
    emptyPackingTab: 'ยังไม่มีสินค้าที่กำลังแพ็ค',
    emptyShippingTab: 'ยังไม่มีสินค้าที่อยู่ในการจัดส่ง',
    emptyHistoryTab: 'ยังไม่มีประวัติการสั่งซื้อ',
    deliveredAtLabel: 'ได้รับสินค้าเมื่อ',
    orderTimeLabel: 'เวลาสั่งซื้อ',
    viewBillDetailsBtn: 'ดูรายละเอียด & บิล',
    hideDetailsBtn: 'ซ่อนรายละเอียด',
    categories: {
      all: 'ทั้งหมด',
      clothing: 'เสื้อผ้าและแฟชั่น',
      drinkware: 'แก้วและขวดน้ำ',
      'audio-tech': 'เครื่องเสียงและโต๊ะทำงาน',
      bags: 'กระเป๋าและจัดระเบียบ',
      'home-living': 'เครื่องใช้และแต่งบ้าน',
    },
    colors: {
      sky: 'สีฟ้าอ่อน',
      black: 'สีดำ',
      red: 'สีแดง',
      white: 'สีขาว',
      mint: 'สีเขียวมิ้นท์',
    },
    orderSteps: [
      'ร้านค้ารับออเดอร์แล้ว',
      'กำลังเตรียมออเดอร์',
      'ฝากออเดอร์แล้ว',
      'กำลังอยู่ในการจัดส่ง',
      'ออเดอร์ถึงปลายทางแล้ว',
    ],
  },
  en: {
    welcomeUser: 'Welcome',
    backBtn: 'Back',
    openMenuAria: 'Open side menu',
    menuDrawerTitle: 'Customer Menu',
    menuProfile: 'Profile',
    menuNotifications: 'Notifications',
    menuSupport: 'Customer Support',
    menuChangeLanguage: 'Language & Currency',
    menuTerms: 'Terms of Service',
    menuSwitchAccount: 'Switch Account',
    menuLogout: 'Log Out',
    menuHalfHint: 'Select your preferred language (4 languages)',
    searchPlaceholder: 'Search products, home goods, or clothing...',
    searchBtn: 'Search',
    scanBtn: 'Scan Photo',
    noSearchMatch: 'No products matched',
    tryImageScan: 'Try scanning a product photo instead',
    seeAllSearchResults: 'View all search results in catalog',
    promoSlide1Badge: 'New Member Offer · 15% OFF',
    promoSlide1Title: 'Claim 15% OFF Welcome Coupon',
    promoSlide2BadgePrefix: 'Promo Discount',
    promoSlide3Badge: 'Buy 1 Get 1 Free Special Deal',
    claimCouponBtn: 'Claim Code',
    couponClaimedBtn: 'Claimed · WELCOME15',
    couponUsedBtn: 'WELCOME15 Used',
    viewPromoBtn: 'View Promo',
    addToCartBtn: 'Add to Cart',
    buyNowBtn: 'Pay Now',
    colAll: 'All Items',
    colPromo: 'Promotions',
    colBestSeller: 'Best Sellers',
    colTrending: 'Trending Now',
    colNewArrival: 'New Arrivals',
    homeCatalogTitle: 'All Products (Home Goods & Apparel)',
    homeCatalogSubtitle: 'Browse 100+ curated items with live color & size preview',
    seeAllBtn: 'Filter View',
    catalogKicker: 'Mini Shop Storefront',
    catalogHeading: 'Explore All Store Products',
    foundItemsPrefix: 'Found',
    showingItemsPrefix: 'Showing',
    itemsUnit: 'items',
    loadMoreBtn: 'Load More Products',
    noCatalogResultsTitle: 'No matching products found',
    noCatalogResultsSubtitle: 'Try clearing your search or choosing all categories',
    showAllProductsBtn: 'Show All Products',
    outOfStock: 'Out of Stock',
    inStockPrefix: 'In stock',
    colorsUnit: 'colors',
    sizesUnit: 'sizes',
    bogoBadge: 'Buy 1 Get 1',
    bogoPromoLabel: 'Buy 1 Get 1 Free Deal (2 items included)',
    chooseColor: 'Select Color',
    chooseSize: 'Select Size',
    sizeMainPrice: 'Base price',
    quantityLabel: 'Quantity',
    tapPreviewHint: 'Tap any color or size to update the product color & size live',
    promoLabel: 'Promotion',
    sizeVisualLabel: 'Size',
    myCartTitle: 'My Cart',
    shippingPaymentTitle: 'Shipping & Payment',
    scanQrTitle: 'Scan Bank QR to Pay',
    emptyCartTitle: 'Your cart is empty',
    emptyCartSubtitle: 'Explore our curated home goods, tech, and clothing collection',
    browseProductsBtn: 'Browse Products',
    choosePaymentChannel: 'Choose Bank Payment Method',
    shippingToPrefix: 'Deliver to',
    editAddressBtn: 'Edit Address',
    subtotalLabel: 'Subtotal',
    discount15Label: 'New Member 15% OFF (WELCOME15)',
    shippingFeeLabel: 'Shipping Fee',
    freeLabel: 'Free',
    netTotalLabel: 'Total',
    payCreateQrBtn: 'Pay Now (Generate QR)',
    payEnterAddressBtn: 'Pay Now · Enter Address',
    createQrBtn: 'Generate Payment QR',
    waitingBankNotice: 'Waiting for automatic bank verification',
    paidRedirectNotice: 'Payment received · Opening Order Tracking...',
    testCallbackBtn: 'Simulate Bank Paid (Test Callback)',
    notificationsHeaderKicker: 'Alerts & Special Offers',
    notificationsHeaderTitle: 'My Notifications',
    ordersTrackingKicker: 'Real-Time Order Tracking',
    ordersTrackingTitle: 'Orders & Delivery Status',
    noOrdersYet: 'No orders yet. Once paid, your tracking status appears here.',
    orderNumberLabel: 'Order ID',
    totalPaidLabel: 'Total Amount',
    orderDetailsTitle: 'Items & Delivery Address',
    recipientLabel: 'Recipient',
    addressLabel: 'Address',
    branchLabel: 'Shipping Branch',
    profileKicker: 'Account & Saved Addresses',
    profileTitle: 'Member Profile & Addresses',
    addAddressBtn: 'Add New Address',
    logoutBtn: 'Log Out',
    noAddressesSaved: 'No saved shipping addresses yet',
    adminConsoleTitle: 'Store Admin Console (Bank & Google Sheets)',
    adminConsoleSubtitle: 'Manage bank accounts, payments, inventory, and Google Sheets / Gmail sync',
    supportKicker: 'Mini Shop Customer Care',
    supportTitle: 'Customer Support',
    supportDesc: 'Reach our support team directly via WhatsApp or Facebook using the channels below.',
    contactChannelsTitle: 'Contact Channels',
    contactChannelsDesc: 'Chat with our team on WhatsApp or visit our Facebook page',
    chatWhatsapp: 'Chat WhatsApp',
    openFacebook: 'Open Facebook',
    termsKicker: 'Store Policies & Terms',
    termsTitle: 'Terms of Service',
    termsPlaceholderTitle: 'Terms of Service (Content Coming Soon)',
    termsPlaceholderDesc: 'This section is reserved for Mini Shop Terms of Service, return policy, and privacy terms to be added later.',
    scanModalTitle: 'Visual Product Search',
    scanModalSubtitle: 'Take or upload a photo to find matching items in the store',
    takePhotoBtn: 'Take Photo',
    chooseGalleryBtn: 'Choose Image',
    analyzingImage: 'Analyzing image and finding similar items...',
    matchedProductsTitle: 'Similar Store Products',
    similarityLabel: 'Match',
    noScanMatch: 'No matching products found. Try another photo.',
    changeAvatarBtn: 'Change Profile Photo',
    uploadAvatarBtn: 'Upload Profile Photo',
    changeFrameBtn: 'Change Frame',
    framePickerTitle: 'Choose Profile Frame Color',
    framePickerSubtitle: 'Select an international standard color and confirm',
    confirmFrameBtn: 'Confirm Frame',
    viewLargeAvatarHint: 'Tap photo to view full size or change photo/frame',
    largeAvatarTitle: 'Profile Photo & Frame',
    editNameBtn: 'Edit Full Name',
    firstNameLabel: 'First Name',
    lastNameLabel: 'Last Name',
    saveNameBtn: 'Save Name',
    changePhoneBtn: 'Change Phone',
    changePhoneTitle: 'Change Phone Number',
    currentPhoneLabel: 'Current Registered Phone',
    confirmPasswordLabel: 'Confirm Account Password *',
    confirmPasswordPlaceholder: 'Enter your login password',
    sendOtpToOldPhoneBtn: 'Verify Password',
    otpSentToOldPhonePrefix: 'OTP sent to old phone',
    testOtpCodeLabel: 'Test OTP Code',
    enterOtpLabel: 'Enter 6-Digit OTP *',
    verifyOtpBtn: 'Verify OTP',
    newPhoneLabel: 'New Phone Number *',
    newPhonePlaceholder: '020xxxxxxxx',
    saveNewPhoneBtn: 'Save New Phone Number',
    wrongPasswordError: 'Incorrect password. Please try again.',
    wrongOtpError: 'Invalid OTP code. Please check and try again.',
    invalidPhoneError: 'Please enter a valid phone number (at least 8 digits).',
    samePhoneError: 'New phone number must be different from your current one.',
    duplicatePhoneError: 'This phone number is already registered to another account.',
    resendOtpInPrefix: 'Resend OTP in',
    secondsUnit: 's',
    resendOtpBtn: 'Resend OTP',
    provinceLabel: 'Select Province *',
    shippingBranchLabel: 'Select Shipping Carrier *',
    saveLocationBtn: 'Save Delivery Option',
    cancelBtn: 'Cancel',
    addLocationTitle: 'Select Province & Shipping Carrier (1–10 items)',
    emptyLocationsHint: 'No saved shipping branches yet. Add your carrier, province, district, and branch.',
    shippingFlowTitle: 'Select Carrier & Delivery Branch',
    stepSelectCarrier: '1. Select Shipping Carrier *',
    stepSelectProvince: '2. Select Province *',
    stepSelectDistrict: '3. Select District *',
    stepEnterBranch: '4. Enter Branch Name *',
    branchPlaceholder: 'e.g. Phontong Branch, Dongdok Branch...',
    confirmShippingBtn: 'Confirm Shipping Info',
    districtLabel: 'District',
    branchNameLabel: 'Branch',
    districtsUnit: 'districts',
    walletTitle: 'Payment Wallet & Bank Accounts',
    walletSubtitle: 'Add your bank account (BCEL One, LDB, JDB, INDOCHINA)',
    addPaymentMethodBtn: 'Add Payment Method',
    selectBankLabel: 'Select Bank *',
    realBankInfoNote: 'Note: Account name and account number must match your real bank account',
    bankAccountNameLabel: 'Bank Account Name (Letters only) *',
    bankAccountNamePlaceholder: 'e.g. SOMPHONE KEOMANY',
    bankAccountNameNumberError: 'Account name must contain letters only (no numbers allowed)',
    bankAccountNumberLabel: 'Bank Account Number (Digits only) *',
    bankAccountNumberPlaceholder: 'e.g. 010120001234567001',
    bankAccountNumberTextError: 'Account number must contain digits only (no letters allowed)',
    bankAccountNumberLengthError: 'Please enter at least 6 digits for the account number',
    verifyAccountPasswordLabel: 'Verify Account Password *',
    verifyPasswordBtn: 'Verify Password',
    passwordVerifiedOk: 'Password verified. You can now confirm and save.',
    confirmSaveBankBtn: 'Confirm & Save',
    emptyWalletHint: 'No saved bank accounts yet. Click Add Payment Method to link an account.',
    selectAllItems: 'Select All',
    selectedItemsLabel: 'Selected',
    selectItemToPayHint: 'Please select at least 1 item to proceed to payment',
    systemFeeLabel: 'System Fee',
    systemFeeRateHint: '₭1,000 / item',
    shippingSizeFeeLabel: 'Shipping Fee (Auto by Size)',
    shippingSizeRateHint: 'S ₭7,000 · M ₭10,000 · L+ ₭15,000',
    grandTotalLabel: 'Grand Total',
    paySelectedBtn: 'Pay Now',
    confirmAddressStepTitle: 'Select & Confirm Delivery Address',
    confirmAddressNextBtn: 'Confirm Delivery Address',
    selectBankStepTitle: 'Select Bank to Pay',
    selectBankStepSubtitle: 'Choose 1 of 4 supported banks to generate your payment QR Code',
    linkedAccountBadge: 'Linked in Profile',
    confirmBankShowQrBtn: 'Confirm & Show QR Code',
    sampleQrBadge: 'Sample Payment QR Code',
    sampleQrNote: 'This is a simulated sample QR code matching your exact grand total',
    sizeLabel: 'Size',
    qtyLabel: 'Qty',
    soldCountPrefix: 'Sold',
    reviewsSectionTitle: 'Customer Reviews & Feedback',
    reviewsUnit: 'reviews',
    verifiedBuyerBadge: 'Verified Purchase',
    writeReviewTitle: 'Write a Review',
    writeReviewPlaceholder: 'Share your feedback about this product...',
    submitReviewBtn: 'Post Review',
    storeLabel: 'Store',
    deleteItemBtn: 'Delete',
    qrTabLabel: 'Payment QR',
    attachProofTabLabel: 'Attach Proof',
    oneTimeScanBadge: 'Single-Use QR · 5-Min Timer',
    qrTimeRemainingLabel: 'Time left',
    qrExpiredTitle: 'QR Code Expired (5 min elapsed)',
    qrExpiredDesc: 'For security, this single-use QR code has expired. Please tap Pay Again to generate a fresh QR code.',
    retryPaymentBtn: 'Pay Again',
    uploadSlipTitle: 'Attach Bank Transfer Slip',
    uploadSlipHint: 'Tap to choose your transfer receipt image',
    slipNoteLabel: 'Transfer Reference / Note (Optional)',
    submitSlipBtn: 'Confirm & Submit Payment Proof',
    slipRequiredError: 'Please attach your transfer slip image before confirming',
    attachedProofLabel: 'Attached Payment Proof',
    cancelPaymentBtn: 'Cancel Payment',
    storeReceiptTitle: 'Official Store Receipt · Mini Shop',
    viewReceiptBtn: 'View Store Receipt',
    printReceiptBtn: 'Print / Save Bill',
    paidAtLabel: 'Payment Completed At',
    billNumberLabel: 'Unique Bill Number (Tamper-Proof)',
    shippingCarrierLabel: 'Shipping Carrier',
    customerPhoneLabel: 'Customer / Contact Phone',
    receiptVerifiedNote: 'Automatically issued by Mini Shop. Unique non-duplicable official bill ID.',
    goToTrackingBtn: 'Track Order Status',
    backToTopLabel: 'Back to Top',
    tabCart: 'Cart',
    tabPayment: 'Payment',
    tabPacking: 'Packing',
    tabShipping: 'Shipping',
    tabHistory: 'History',
    statusPendingPayment: 'Pending Payment',
    statusPaidSuccess: 'Paid',
    statusPackingSub: 'Packing items',
    statusInDelivery: 'In Delivery',
    statusDeliveredSuccess: 'Delivered',
    confirmReceivedBtn: 'Confirm Received',
    continuePayBtn: 'Pay Now',
    advanceToPackingBtn: 'Move to Packing',
    advanceToShippingBtn: 'Hand to Carrier',
    rateAndReviewTitle: 'Rate & Review Product',
    reviewPlaceholder: 'Write your feedback about the product & delivery...',
    reviewedBadge: 'Reviewed',
    historyFilterFrom: 'From date',
    historyFilterTo: 'To date',
    historyFilterAll: 'All',
    historyFilterToday: 'Today',
    historyFilter7Days: '7 Days',
    historyFilter30Days: '30 Days',
    historyClearFilter: 'Clear',
    emptyPaymentTab: 'No payment orders yet',
    emptyPackingTab: 'No orders currently packing',
    emptyShippingTab: 'No orders currently in delivery',
    emptyHistoryTab: 'No order history yet',
    deliveredAtLabel: 'Received at',
    orderTimeLabel: 'Order time',
    viewBillDetailsBtn: 'Details & Bill',
    hideDetailsBtn: 'Hide details',
    categories: {
      all: 'All',
      clothing: 'Clothing & Apparel',
      drinkware: 'Drinkware',
      'audio-tech': 'Audio & Tech',
      bags: 'Bags & Organizers',
      'home-living': 'Home & Appliances',
    },
    colors: {
      sky: 'Sky Blue',
      black: 'Matte Black',
      red: 'Crimson Red',
      white: 'Pearl White',
      mint: 'Mint Green',
    },
    orderSteps: [
      'Order Confirmed',
      'Preparing Order',
      'Handed to Courier',
      'Out for Delivery',
      'Delivered',
    ],
  },
  zh: {
    welcomeUser: '欢迎光临',
    backBtn: '返回',
    openMenuAria: '打开侧边菜单',
    menuDrawerTitle: '客户菜单',
    menuProfile: '个人资料',
    menuNotifications: '通知消息',
    menuSupport: '联系客服',
    menuChangeLanguage: '语言与货币',
    menuTerms: '服务条款',
    menuSwitchAccount: '切换账号',
    menuLogout: '退出登录',
    menuHalfHint: '请选择界面语言（支持 4 种语言）',
    searchPlaceholder: '搜索商品名称、日用家电或服装...',
    searchBtn: '搜索',
    scanBtn: '拍照搜图',
    noSearchMatch: '未找到相关商品',
    tryImageScan: '尝试使用拍照搜图查找相似商品',
    seeAllSearchResults: '在商品页查看全部结果',
    promoSlide1Badge: '新会员专享 · 立减 15%',
    promoSlide1Title: '立即领取 15% 欢迎优惠券',
    promoSlide2BadgePrefix: '限时特惠',
    promoSlide3Badge: '超值买一送一活动',
    claimCouponBtn: '立即领券',
    couponClaimedBtn: '已领取 · WELCOME15',
    couponUsedBtn: 'WELCOME15 已使用',
    viewPromoBtn: '查看优惠',
    addToCartBtn: '加入购物车',
    buyNowBtn: '立即结算',
    colAll: '全部商品',
    colPromo: '促销特惠',
    colBestSeller: '热销榜单',
    colTrending: '人气推荐',
    colNewArrival: '新品上市',
    homeCatalogTitle: '全部精选商品（家居电器 & 潮流服饰）',
    homeCatalogSubtitle: '超过 100 款实用好物，支持实时切换颜色与尺寸预览',
    seeAllBtn: '分类筛选',
    catalogKicker: 'Mini Shop 在线商城',
    catalogHeading: '浏览全部商城商品',
    foundItemsPrefix: '共找到',
    showingItemsPrefix: '当前显示',
    itemsUnit: '件商品',
    loadMoreBtn: '加载更多商品',
    noCatalogResultsTitle: '未找到符合条件的商品',
    noCatalogResultsSubtitle: '请尝试更换关键词或选择全部分类',
    showAllProductsBtn: '显示全部商品',
    outOfStock: '暂时缺货',
    inStockPrefix: '库存',
    colorsUnit: '种颜色',
    sizesUnit: '个尺寸',
    bogoBadge: '买一送一',
    bogoPromoLabel: '买一送一特惠（共含 2 件商品）',
    chooseColor: '选择颜色',
    chooseSize: '选择尺寸',
    sizeMainPrice: '标准价',
    quantityLabel: '数量',
    tapPreviewHint: '点击颜色或尺寸，即可实时查看商品真实变色与大小变化',
    promoLabel: '优惠活动',
    sizeVisualLabel: '尺寸',
    myCartTitle: '我的购物车',
    shippingPaymentTitle: '收货地址与支付',
    scanQrTitle: '扫码支付订单',
    emptyCartTitle: '购物车还是空的',
    emptyCartSubtitle: '去逛逛精选家居用品、数码好物和服饰吧',
    browseProductsBtn: '去逛逛商品',
    choosePaymentChannel: '选择银行支付方式',
    shippingToPrefix: '配送至',
    editAddressBtn: '修改地址',
    subtotalLabel: '商品小计',
    discount15Label: '新会员 15% 折扣 (WELCOME15)',
    shippingFeeLabel: '运费',
    freeLabel: '免运费',
    netTotalLabel: '实付总额',
    payCreateQrBtn: '去结算（生成收款码）',
    payEnterAddressBtn: '去结算 · 填写地址',
    createQrBtn: '生成支付二维码',
    waitingBankNotice: '等待银行自动核验入账',
    paidRedirectNotice: '已确认收款 · 正在跳转订单追踪页面...',
    testCallbackBtn: '模拟银行已收款（测试回调）',
    notificationsHeaderKicker: '消息通知与专属优惠',
    notificationsHeaderTitle: '我的通知',
    ordersTrackingKicker: '实时物流状态追踪',
    ordersTrackingTitle: '订单与配送进度',
    noOrdersYet: '暂无订单记录，付款成功后可在此查看实时物流状态',
    orderNumberLabel: '订单编号',
    totalPaidLabel: '订单总额',
    orderDetailsTitle: '商品明细与收货地址',
    recipientLabel: '收件人',
    addressLabel: '详细地址',
    branchLabel: '快递网点',
    profileKicker: '账号与收货地址管理',
    profileTitle: '个人资料与收货地址',
    addAddressBtn: '新增收货地址',
    logoutBtn: '退出登录',
    noAddressesSaved: '暂无已保存的收货地址',
    adminConsoleTitle: '商家后台管理（银行 & Google Sheets）',
    adminConsoleSubtitle: '管理收款银行账号、对账、库存与 Google Sheets / Gmail 同步',
    supportKicker: 'Mini Shop 客户服务中心',
    supportTitle: '联系客服',
    supportDesc: '如需查询订单进度或咨询商品信息，可通过以下官方渠道直接联系我们。',
    contactChannelsTitle: '更多联系方式',
    contactChannelsDesc: '欢迎通过 WhatsApp 或 Facebook 联系我们的客服团队',
    chatWhatsapp: 'WhatsApp 客服',
    openFacebook: '打开 Facebook',
    termsKicker: '平台规则与政策',
    termsTitle: '服务条款',
    termsPlaceholderTitle: '服务条款（内容正在完善中）',
    termsPlaceholderDesc: '此页面预留用于展示 Mini Shop 服务条款、退换货政策及隐私保护说明，后续将补充完整内容。',
    scanModalTitle: '拍照识图找同款',
    scanModalSubtitle: '拍摄或上传商品照片，快速匹配店内相似商品',
    takePhotoBtn: '拍照搜索',
    chooseGalleryBtn: '从相册选择',
    analyzingImage: '正在智能识别图片并匹配商品...',
    matchedProductsTitle: '店内相似商品推荐',
    similarityLabel: '相似度',
    noScanMatch: '暂未找到相似商品，请更换清晰图片重试',
    changeAvatarBtn: '更换头像',
    uploadAvatarBtn: '上传头像',
    changeFrameBtn: '更换头像框',
    framePickerTitle: '选择头像框颜色',
    framePickerSubtitle: '选择国际标准颜色并点击确认',
    confirmFrameBtn: '确认头像框',
    viewLargeAvatarHint: '点击头像查看大图或更换头像/边框',
    largeAvatarTitle: '个人头像与边框',
    editNameBtn: '修改姓名',
    firstNameLabel: '名字',
    lastNameLabel: '姓氏',
    saveNameBtn: '保存姓名',
    changePhoneBtn: '更换手机号',
    changePhoneTitle: '更换手机号码',
    currentPhoneLabel: '原注册手机号',
    confirmPasswordLabel: '确认账号密码 *',
    confirmPasswordPlaceholder: '请输入当前登录密码',
    sendOtpToOldPhoneBtn: '确认密码',
    otpSentToOldPhonePrefix: '已发送验证码至原手机号',
    testOtpCodeLabel: '测试验证码',
    enterOtpLabel: '输入 6 位验证码 *',
    verifyOtpBtn: '验证 OTP',
    newPhoneLabel: '新手机号码 *',
    newPhonePlaceholder: '020xxxxxxxx',
    saveNewPhoneBtn: '保存新手机号',
    wrongPasswordError: '账号密码不正确，请重试',
    wrongOtpError: '验证码错误，请重新核对',
    invalidPhoneError: '请输入有效的新手机号（至少 8 位数字）',
    samePhoneError: '新手机号不能与原手机号相同',
    duplicatePhoneError: '该手机号已被其他账号注册',
    resendOtpInPrefix: '重新发送倒计时',
    secondsUnit: '秒',
    resendOtpBtn: '重新发送验证码',
    provinceLabel: '选择省份 *',
    shippingBranchLabel: '选择物流快递 *',
    saveLocationBtn: '保存配送选项',
    cancelBtn: '取消',
    addLocationTitle: '选择省份和物流方式（可保存 1–10 个）',
    emptyLocationsHint: '暂无已保存的物流网点，点击新增选择快递、省份、县区和网点名称',
    shippingFlowTitle: '选择快递公司与收货网点',
    stepSelectCarrier: '1. 选择快递公司 *',
    stepSelectProvince: '2. 选择省份 *',
    stepSelectDistrict: '3. 选择城市 / 县区 *',
    stepEnterBranch: '4. 填写配送网点名称 *',
    branchPlaceholder: '例如：Phontong 网点、Dongdok 网点...',
    confirmShippingBtn: '确认配送信息',
    districtLabel: '县区',
    branchNameLabel: '网点',
    districtsUnit: '个县区',
    walletTitle: '我的钱包与银行卡管理',
    walletSubtitle: '添加您的银行账户（BCEL One、LDB、JDB、INDOCHINA）',
    addPaymentMethodBtn: '添加支付方式',
    selectBankLabel: '选择银行 *',
    realBankInfoNote: '注意：银行账户姓名与账号必须与真实信息一致',
    bankAccountNameLabel: '银行账户姓名（仅限文字）*',
    bankAccountNamePlaceholder: '例如 SOMPHONE KEOMANY',
    bankAccountNameNumberError: '账户姓名只能填写文字，禁止输入数字',
    bankAccountNumberLabel: '银行账号（仅限数字）*',
    bankAccountNumberPlaceholder: '例如 010120001234567001',
    bankAccountNumberTextError: '银行账号只能填写数字，禁止输入文字',
    bankAccountNumberLengthError: '请输入至少 6 位银行账号数字',
    verifyAccountPasswordLabel: '验证登录账号密码 *',
    verifyPasswordBtn: '验证密码',
    passwordVerifiedOk: '密码验证成功，可点击确认保存',
    confirmSaveBankBtn: '确认保存',
    emptyWalletHint: '暂无已添加的银行账户，点击添加支付方式绑定账户',
    selectAllItems: '全选',
    selectedItemsLabel: '已选商品',
    selectItemToPayHint: '请至少勾选 1 件需要结算的商品',
    systemFeeLabel: '系统服务费',
    systemFeeRateHint: '₭1,000 / 件',
    shippingSizeFeeLabel: '运费（按尺码自动计算）',
    shippingSizeRateHint: 'S码 ₭7,000 · M码 ₭10,000 · L码及以上 ₭15,000',
    grandTotalLabel: '应付总额',
    paySelectedBtn: '立即支付',
    confirmAddressStepTitle: '选择并确认收货地址',
    confirmAddressNextBtn: '确认收货地址',
    selectBankStepTitle: '选择支付银行',
    selectBankStepSubtitle: '请从以下 4 家银行中选择付款渠道并生成二维码',
    linkedAccountBadge: '已绑定账户',
    confirmBankShowQrBtn: '确认并生成二维码',
    sampleQrBadge: '模拟支付示例二维码',
    sampleQrNote: '此为演示用示例二维码，金额与您勾选的商品总额一致',
    sizeLabel: '尺码',
    qtyLabel: '数量',
    soldCountPrefix: '已售',
    reviewsSectionTitle: '买家评价与反馈',
    reviewsUnit: '条评价',
    verifiedBuyerBadge: '已购验证',
    writeReviewTitle: '发表评价',
    writeReviewPlaceholder: '分享您对这件商品的使用体验...',
    submitReviewBtn: '提交评价',
    storeLabel: '店铺',
    deleteItemBtn: '删除',
    qrTabLabel: '付款二维码',
    attachProofTabLabel: '上传付款凭证',
    oneTimeScanBadge: '仅限单次扫码 · 5分钟倒计时',
    qrTimeRemainingLabel: '剩余时间',
    qrExpiredTitle: '二维码已过期（已满5分钟）',
    qrExpiredDesc: '为保障安全，此单次二维码已超时失效，请重新点击支付以生成新二维码。',
    retryPaymentBtn: '重新支付',
    uploadSlipTitle: '上传银行转账回执截图',
    uploadSlipHint: '点击从设备选择付款凭证图片',
    slipNoteLabel: '转账备注 / 流水号（选填）',
    submitSlipBtn: '确认并提交付款凭证',
    slipRequiredError: '请先上传转账凭证图片再确认',
    attachedProofLabel: '已上传的付款凭证',
    cancelPaymentBtn: '取消支付',
    storeReceiptTitle: '官方购物收据 · Mini Shop',
    viewReceiptBtn: '查看商家电子单据',
    printReceiptBtn: '打印 / 保存收据',
    paidAtLabel: '付款完成时间',
    billNumberLabel: '唯一防伪账单号',
    shippingCarrierLabel: '物流快递公司',
    customerPhoneLabel: '客户 / 联系电话',
    receiptVerifiedNote: '由 Mini Shop 系统自动签发，唯一防伪单号不可重复或伪造',
    goToTrackingBtn: '查看物流追踪',
    backToTopLabel: '返回顶部',
    tabCart: '购物车',
    tabPayment: '付款',
    tabPacking: '打包中',
    tabShipping: '配送中',
    tabHistory: '订单历史',
    statusPendingPayment: '等待付款',
    statusPaidSuccess: '付款成功',
    statusPackingSub: '正在打包商品',
    statusInDelivery: '配送中',
    statusDeliveredSuccess: '已送达',
    confirmReceivedBtn: '确认收货',
    continuePayBtn: '立即付款',
    advanceToPackingBtn: '进入打包阶段',
    advanceToShippingBtn: '交付物流配送',
    rateAndReviewTitle: '商品评分与评价',
    reviewPlaceholder: '写下您对商品和配送的评价...',
    reviewedBadge: '已评价',
    historyFilterFrom: '开始日期',
    historyFilterTo: '结束日期',
    historyFilterAll: '全部',
    historyFilterToday: '今天',
    historyFilter7Days: '7天',
    historyFilter30Days: '30天',
    historyClearFilter: '清除筛选',
    emptyPaymentTab: '暂无付款订单',
    emptyPackingTab: '暂无打包中订单',
    emptyShippingTab: '暂无配送中订单',
    emptyHistoryTab: '暂无订单历史',
    deliveredAtLabel: '签收时间',
    orderTimeLabel: '下单时间',
    viewBillDetailsBtn: '查看详情与账单',
    hideDetailsBtn: '收起详情',
    categories: {
      all: '全部',
      clothing: '潮流服饰',
      drinkware: '杯具水壶',
      'audio-tech': '数码办公',
      bags: '箱包收纳',
      'home-living': '家居电器',
    },
    colors: {
      sky: '浅蓝色',
      black: '经典黑',
      red: '中国红',
      white: '珍珠白',
      mint: '薄荷绿',
    },
    orderSteps: [
      '商家已接单',
      '正在备货打包',
      '已交付快递',
      '正在派送中',
      '已送达目的地',
    ],
  },
};

export function getLocalizedText(
  values: Partial<Record<AppLanguage, string | undefined | null>>,
  lang: AppLanguage,
  fallback = ''
): string {
  const direct = values[lang];
  if (typeof direct === 'string' && direct.trim()) {
    return direct.trim();
  }
  // Fallback chain: Default Language (Lao 'lo') -> Thai -> English -> Chinese -> explicit fallback
  const order: AppLanguage[] = ['lo', 'th', 'en', 'zh'];
  for (const code of order) {
    const candidate = values[code];
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate.trim();
    }
  }
  return fallback;
}

export function getLocalizedProductName(product: Product, lang: AppLanguage): string {
  return getLocalizedText(
    {
      lo: product.nameI18n?.lo || product.name,
      th: product.nameI18n?.th || product.nameTh,
      en: product.nameI18n?.en || product.nameEn,
      zh: product.nameI18n?.zh || product.nameZh,
    },
    lang,
    product.name || product.nameEn || ''
  );
}

export function getLocalizedProductDescription(
  product: Product,
  lang: AppLanguage
): string {
  const explicit =
    lang === 'th'
      ? product.descriptionI18n?.th || product.descriptionTh
      : lang === 'en'
      ? product.descriptionI18n?.en || product.descriptionEn
      : lang === 'zh'
      ? product.descriptionI18n?.zh || product.descriptionZh
      : product.descriptionI18n?.lo || product.description;

  if (typeof explicit === 'string' && explicit.trim()) {
    return explicit.trim();
  }

  // Auto-localize standard store-generated descriptions if no custom translation was entered
  const baseDesc = (product.description || '').trim();
  if (baseDesc) {
    const storeDescMatch = baseDesc.match(/^ສິນຄ້າຄຸນນະພາບຈາກຮ້ານ\s+(.+)$/);
    if (storeDescMatch) {
      const storeName = storeDescMatch[1].trim();
      if (lang === 'th') return `สินค้าคุณภาพจากร้าน ${storeName}`;
      if (lang === 'en') return `Quality product from ${storeName}`;
      if (lang === 'zh') return `来自 ${storeName} 的精选好物`;
      return baseDesc;
    }
  }

  return getLocalizedText(
    {
      lo: product.descriptionI18n?.lo || product.description,
      th: product.descriptionI18n?.th || product.descriptionTh,
      en: product.descriptionI18n?.en || product.descriptionEn,
      zh: product.descriptionI18n?.zh || product.descriptionZh,
    },
    lang,
    baseDesc
  );
}

export function getLocalizedProductSpecs(
  product: Product,
  lang: AppLanguage
): string {
  const explicit =
    lang === 'th'
      ? product.specsTh
      : lang === 'en'
      ? product.specsEn
      : lang === 'zh'
      ? product.specsZh
      : product.specs;

  if (typeof explicit === 'string' && explicit.trim()) {
    return explicit.trim();
  }

  const baseSpecs = (product.specs || '').trim();
  if (
    baseSpecs === 'ພ້ອມຈັດສົ່ງ' ||
    baseSpecs === 'สินค้าพร้อมส่ง' ||
    baseSpecs === 'พร้อมจัดส่ง' ||
    baseSpecs === 'Ready to ship'
  ) {
    if (lang === 'th') return 'พร้อมจัดส่ง';
    if (lang === 'en') return 'Ready to ship';
    if (lang === 'zh') return '现货速发';
    return 'ພ້ອມຈັດສົ່ງ';
  }

  return getLocalizedText(
    {
      lo: product.specs,
      th: product.specsTh,
      en: product.specsEn,
      zh: product.specsZh,
    },
    lang,
    baseSpecs
  );
}

export function getLocalizedProductPromotion(
  product: Product,
  lang: AppLanguage
): string {
  const explicit =
    lang === 'th'
      ? product.promotionTh
      : lang === 'en'
      ? product.promotionEn
      : lang === 'zh'
      ? product.promotionZh
      : product.promotion;

  if (typeof explicit === 'string' && explicit.trim()) {
    return explicit.trim();
  }

  const basePromo = (product.promotion || '').trim();
  if (basePromo) {
    const pctMatch = basePromo.match(/(?:ຫຼຸດ|ลด|ສ່ວນຫຼຸດ|ส่วนลด)\s*(\d+)\s*%/i);
    if (pctMatch) {
      const pct = pctMatch[1];
      if (lang === 'th') return `ลดพิเศษ ${pct}%`;
      if (lang === 'en') return `${pct}% Off Special Deal`;
      if (lang === 'zh') return `限时特惠 ${pct}% OFF`;
    }
    if (basePromo.includes('1 ແຖມ 1') || basePromo.includes('1 แถม 1')) {
      return TRANSLATIONS[lang].bogoPromoLabel;
    }
    if (basePromo === 'ສິນຄ້າໃໝ່' || basePromo === 'สินค้าใหม่') {
      if (lang === 'th') return 'สินค้ามาใหม่';
      if (lang === 'en') return 'New Arrival';
      if (lang === 'zh') return '新品上市';
    }
  }

  return getLocalizedText(
    {
      lo: product.promotion,
      th: product.promotionTh,
      en: product.promotionEn,
      zh: product.promotionZh,
    },
    lang,
    basePromo
  );
}

export function getLocalizedCategoryLabel(
  category: ProductCategory,
  lang: AppLanguage,
  fallbackLabel?: string
): string {
  const presetMap = TRANSLATIONS[lang].categories as Record<string, string>;
  if (presetMap[category]) {
    return presetMap[category];
  }
  if (fallbackLabel && fallbackLabel.trim()) {
    return fallbackLabel.trim();
  }
  return category;
}

export function getLocalizedCollectionLabel(
  col: CollectionFilter,
  lang: AppLanguage
): string {
  const t = TRANSLATIONS[lang];
  switch (col) {
    case 'promotion':
      return t.colPromo;
    case 'best-seller':
      return t.colBestSeller;
    case 'trending':
      return t.colTrending;
    case 'new-arrival':
      return t.colNewArrival;
    default:
      return t.colAll;
  }
}

export function getLocalizedColorLabel(
  variant: { id: string; colorKey?: ColorKey; label: string },
  lang: AppLanguage
): string {
  if (variant.colorKey && TRANSLATIONS[lang].colors[variant.colorKey]) {
    return TRANSLATIONS[lang].colors[variant.colorKey];
  }
  if (variant.id === 'matte-black') return TRANSLATIONS[lang].colors.black;
  if (variant.id === 'crimson-red') return TRANSLATIONS[lang].colors.red;
  if (variant.id === 'pearl-white') return TRANSLATIONS[lang].colors.white;
  if (variant.id === 'mint-green') return TRANSLATIONS[lang].colors.mint;
  if (variant.id === 'sky-blue') return TRANSLATIONS[lang].colors.sky;
  return variant.label;
}
