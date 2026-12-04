import { AppLanguage } from '../types/shop';

export interface AdminTranslations {
  // Top Admin Header & Tabs
  controlCenterLabel: string;
  controlCenterTitle: string;
  statOrders: string;
  statStores: string;
  statProducts: string;
  statMembers: string;
  tabOrders: string;
  tabStores: string;
  tabCustomers: string;
  tabPayments: string;
  tabWorkspace: string;

  // Payments Tab
  bankConnectTitle: string;
  bankConnectSubtitle: string;
  singleAccountLimitBadge: string;
  singleAccountLimitNotice: string;
  editReceivingAccountBtn: string;
  selectBankStepTitle: string;
  backBtn: string;
  accountNameLabel: string;
  accountNamePlaceholder: string;
  accountNameNoDigitsError: string;
  accountNumberLabel: string;
  accountNumberPlaceholder: string;
  accountNumberDigitsOnlyError: string;
  accountNumberMinLengthError: string;
  qrStepTitle: string;
  qrStepSubtitle: string;
  uploadQrBtn: string;
  useDefaultQrBtn: string;
  qrRequiredError: string;
  qrUploadError: string;
  adminPasswordStepTitle: string;
  adminPasswordStepSubtitle: string;
  adminPasswordPlaceholder: string;
  verifyAdminPasswordBtn: string;
  verifyingPasswordBtn: string;
  adminPasswordVerifiedOk: string;
  confirmSaveAccountBtn: string;
  activeQrPreviewLabel: string;
  bankSavedSuccess: string;
  pendingPaymentsTitle: string;
  pendingPaymentsSubtitle: string;
  noPendingPayments: string;
  amountLabel: string;
  confirmPaymentBtn: string;
  approvePaymentBtn: string;
  rejectPaymentBtn: string;
  approvalAlertBannerTitle: string;
  approvalAlertBannerSubtitle: string;
  waitingAdminApprovalBadge: string;
  rejectedNotReceivedBadge: string;
  rejectedAtPrefix: string;
  slipAttachedBadge: string;
  awaitingTransferBadge: string;
  gmailAlertSentBadge: string;
  paidOrdersTitle: string;
  noPaidOrders: string;
  updateOrderAriaPrefix: string;
  openFinanceApprovalTabBtn: string;
  bankNotBoundBadge: string;
  bankNotBoundWarning: string;

  // Income & Expense Summary Ledger
  financeSummaryTitle: string;
  financeSummarySubtitle: string;
  totalIncomeLabel: string;
  totalExpenseLabel: string;
  netBalanceLabel: string;
  approvedBillsCountLabel: string;
  incomeProductSalesLabel: string;
  incomeSystemFeeLabel: string;
  incomeShippingFeeLabel: string;
  addExpenseTitle: string;
  expenseTitlePlaceholder: string;
  expenseAmountPlaceholder: string;
  expenseNotePlaceholder: string;
  expenseCategoryLabel: string;
  expenseCatShipping: string;
  expenseCatSupplier: string;
  expenseCatPackaging: string;
  expenseCatMarketing: string;
  expenseCatOther: string;
  addExpenseBtn: string;
  expenseValidationError: string;
  expenseAddedSuccess: string;
  ledgerTitle: string;
  ledgerFilterAll: string;
  ledgerFilterIncome: string;
  ledgerFilterExpense: string;
  ledgerEmpty: string;
  ledgerIncomeTag: string;
  ledgerExpenseTag: string;
  deleteExpenseAria: string;
  billsUnit: string;

  // Workspace Tab
  workspaceTitle: string;
  workspaceSubtitle: string;
  logoutShortBtn: string;
  workspaceConnectHint: string;
  connectingGoogle: string;
  signInWithGoogle: string;
  connectedAs: string;
  openSheetBtn: string;
  pullProductsBtn: string;
  pushProductsBtn: string;
  creatingSheet: string;
  createNewSheetBtn: string;
  sheetUrlPlaceholder: string;
  connectBtn: string;
  gmailNotifyLabel: string;
  saveBtn: string;
  sheetCustomersTitle: string;
  reloadBtn: string;
  noSheetCustomers: string;
  colCode: string;
  colCustomerName: string;
  colPhone: string;
  colStatus: string;

  // Order Lookup Tab
  orderSearchTitle: string;
  orderSearchSubtitle: string;
  orderSummaryAll: string;
  orderSummaryDone: string;
  orderSummaryCancelled: string;
  orderSearchPlaceholder: string;
  clearSearchAria: string;
  filterAll: string;
  filterPending: string;
  filterActive: string;
  filterCompleted: string;
  filterCancelled: string;
  stagePending: string;
  stagePaid: string;
  stagePacking: string;
  stageShipping: string;
  stageDelivered: string;
  stageCancelled: string;
  noOrdersYet: string;
  noOrdersMatched: string;
  showAllOrdersBtn: string;
  storeLabel: string;
  totalQtyLabel: string;
  piecesUnit: string;
  carrierLabel: string;
  viewReceiptBtn: string;
  viewChatBtn: string;
  colSku: string;
  colProductOption: string;
  colStore: string;
  colQty: string;
  colTotal: string;
  adminNotePlaceholder: string;
  shippingStatusAriaPrefix: string;
  confirmPaidShortBtn: string;
  markCompletedRetroBtn: string;
  markCancelledRetroBtn: string;
  markedCompletedAt: string;
  markedCancelledAt: string;
  adminNoteLabel: string;
  chatHeaderPrefix: string;
  chatBillLabel: string;
  closeChatAria: string;
  noChatYet: string;
  noChatHint: string;
  storeAdminSenderFallback: string;
  chatReplyPlaceholder: string;
  sendMessageBtn: string;

  // Store Manager Tab
  storeSearchTitle: string;
  storeSearchSubtitle: string;
  storeSearchPlaceholder: string;
  clearStoreSearchAria: string;
  noStoreMatched: string;
  productsCountUnit: string;
  hasPromoShort: string;
  editStoreTitlePrefix: string;
  saveStoreBtn: string;
  storeNameLabel: string;
  storeNamePlaceholder: string;
  storeLogoLabel: string;
  uploadLogoBtn: string;
  logoUploadedPlaceholder: string;
  logoUrlPlaceholder: string;
  removeLogoTitle: string;
  promoSettingsTitle: string;
  promoWaiting: string;
  promoExpired: string;
  promoActive: string;
  promoTitleLabel: string;
  promoTitlePlaceholder: string;
  promoStartLabel: string;
  promoEndLabel: string;
  promoDiscountLabel: string;
  promoDiscountPlaceholder: string;
  promoSlideHint: string;
  promoSlideActiveTag: string;
  defaultStorePromoTitle: string;
  logoUploadError: string;
  logoInvalidUrlError: string;
  productImageUploadError: string;
  extraImageUploadError: string;
  storeSavedFeedback: (storeName: string) => string;
  productAddedFeedback: (prodName: string, storeName: string) => string;
  storeProductsTitle: (storeName: string, count: number) => string;
  storeProductsSubtitle: string;
  addNewProductBtn: string;
  addNewProductFormTitle: (storeName: string) => string;
  skuPlaceholder: string;
  productNamePlaceholder: string;
  priceKipLabel: string;
  stockQtyLabel: string;
  discountPercentLabel: string;
  promoTextLabel: string;
  defaultNewProdPromo: string;
  productDescPlaceholder: string;
  productPhotosTitle: string;
  mainPhotoAlt: string;
  mainPhotoTag: string;
  extraPhotoAlt: string;
  changeMainPhotoBtn: string;
  addExtraPhotosBtn: string;
  removeExtraPhotoAria: string;
  sizesTitle: string;
  newSizeLabelPlaceholder: string;
  newSizeDimPlaceholder: string;
  newSizeDeltaPlaceholder: string;
  defaultSizeDim: string;
  addSizeBtn: string;
  cancelBtn: string;
  saveNewProductBtn: string;
  noProductsInStore: string;
  sizesUnit: string;
  photosUnit: string;
  stockPrefix: string;
  decreaseStockAria: string;
  increaseStockAria: string;
  closeEditorBtn: string;
  editProductBtn: string;
  skuLabel: string;
  productNameLabel: string;
  promoBadgeLabel: string;
  managePhotosTitle: string;
  addSizesTitle: string;
  sizeShortPlaceholder: string;
  dimShortPlaceholder: string;
  deltaShortPlaceholder: string;
  removeSizeAria: string;
  editSizeLabelPlaceholder: string;
  editSizeDimPlaceholder: string;
  editSizeDeltaPlaceholder: string;
  productSavedInline: string;
  productSaveHint: string;
  saveProductEditBtn: string;
  readyToShipDefault: string;
  qualityProductFromStore: (storeName: string) => string;

  // Customers Tab
  customersTitle: (count: number) => string;
  customersSubtitle: string;
  customersSearchPlaceholder: string;
  noCustomersYet: string;
  noCustomersMatched: string;
  colProfileAccount: string;
  colProfileId: string;
  colCustomerPhone: string;
  colAccountPassword: string;
  colLinkedAccounts: string;
  colOrdersSpent: string;
  registeredPrefix: string;
  syncedFromSheet: string;
  hidePasswordTitle: string;
  showPasswordTitle: string;
  resetPasswordTitle: string;
  resetPasswordBtn: string;
  passwordUpdatedInline: string;
  newPasswordPlaceholder: string;
  noLinkedBank: string;
  ordersUnit: string;
  viewOrderHistoryBtn: string;

  // Admin Toasts in App.tsx
  toastStoreSaved: (name: string) => string;
  toastProductUpdated: (name: string) => string;
  toastProductAdded: (name: string) => string;
  toastOrderCompleted: (orderId: string) => string;
  toastOrderCancelled: (orderId: string) => string;
  toastPasswordReset: (customerId: string) => string;
  toastBankSaved: string;
  toastPaymentConfirmed: (orderId: string) => string;
  toastPaymentRejected: (orderId: string) => string;
  toastOrderStatusUpdated: (orderId: string, status: string) => string;
}

export const ADMIN_I18N: Record<AppLanguage, AdminTranslations> = {
  lo: {
    controlCenterLabel: 'ສູນຄວບຄຸມລະບົບຫຼັງບ້ານ',
    controlCenterTitle: 'ເລືອກເມນູຈັດການອໍເດີ້ ຮ້ານຄ້າ ແລະ ລູກຄ້າ',
    statOrders: 'ອໍເດີ້',
    statStores: 'ຮ້ານຄ້າ',
    statProducts: 'ສິນຄ້າ',
    statMembers: 'ສະມາຊິກ',
    tabOrders: 'ຄົ້ນຫາເລກສິນຄ້າ & ປະຫວັດສັ່ງຊື້',
    tabStores: 'ຈັດການຮ້ານຄ້າ & ສິນຄ້າ',
    tabCustomers: 'ຂໍ້ມູນລູກຄ້າທີ່ລົງທະບຽນ',
    tabPayments: 'ລາຍຮັບ-ລາຍຈ່າຍ & ອະນຸມັດຍອດ',
    tabWorkspace: 'Google Sheets & Gmail',

    bankConnectTitle: 'ບັນຊີຮັບ ແລະ ຈ່າຍຂອງແອັດມິນ (1 ບັນຊີຫຼັກ)',
    bankConnectSubtitle:
      'ຜູກໄດ້ພຽງ 1 ບັນຊີຫຼັກ — ຊື່ບັນຊີ ເລກບັນຊີ ແລະ QR Code ທີ່ທ່ານຜູກນີ້ເທົ່ານັ້ນທີ່ຈະສະແດງໃຫ້ລູກຄ້າທຸກຄັ້ງທີ່ກົດຊຳລະເງິນ',
    singleAccountLimitBadge: 'ຜູກໄດ້ສູງສຸດ 1/1 ບັນຊີ',
    singleAccountLimitNotice:
      'ລະບົບແອັດມິນຮອງຮັບບັນຊີຮັບເງິນຫຼັກພຽງ 1 ບັນຊີເທົ່ານັ້ນ ທຸກຄັ້ງທີ່ແກ້ໄຂ ຫຼື ປ່ຽນບັນຊີຕ້ອງຢືນຢັນລະຫັດຜ່ານແອັດມິນກ່ອນສະເໝີ',
    editReceivingAccountBtn: 'ຜູກ / ແກ້ໄຂບັນຊີຮັບເງິນ & QR Code',
    selectBankStepTitle: 'ຂັ້ນຕອນ 1: ເລືອກທະນາຄານທີ່ຕ້ອງການຜູກ',
    backBtn: 'ກັບຄືນ',
    accountNameLabel: 'ຊື່ບັນຊີທະນາຄານ (ຫ້າມໃສ່ຕົວເລກ) *',
    accountNamePlaceholder: 'ປ້ອນຊື່ບັນຊີແທ້ຂອງທ່ານ',
    accountNameNoDigitsError: 'ຊື່ບັນຊີຕ້ອງເປັນຕົວອັກສອນເທົ່ານັ້ນ ຫ້າມມີຕົວເລກ',
    accountNumberLabel: 'ເລກບັນຊີທະນາຄານ (ຕົວເລກຢ່າງໜ້ອຍ 6 ຫຼັກ) *',
    accountNumberPlaceholder: 'ປ້ອນເລກບັນຊີແທ້ຂອງທ່ານ',
    accountNumberDigitsOnlyError: 'ເລກບັນຊີຕ້ອງເປັນຕົວເລກເທົ່ານັ້ນ',
    accountNumberMinLengthError: 'ກະລຸນາປ້ອນເລກບັນຊີຢ່າງໜ້ອຍ 6 ຫຼັກ',
    qrStepTitle: 'ຂັ້ນຕອນ 3: ອັບໂຫຼດຮູບ QR Code ຮັບເງິນ *',
    qrStepSubtitle:
      'ຮູບ QR ນີ້ຈະເດັ້ງຂຶ້ນຫາລູກຄ້າທຸກການຊຳລະເງິນພ້ອມຊື່ບັນຊີ ເລກບັນຊີ ແລະ ຍອດລວມ',
    uploadQrBtn: 'ອັບໂຫຼດຮູບ QR ໃໝ່',
    useDefaultQrBtn: 'ໃຊ້ຮູບ LAO QR ຫຼັກຂອງຮ້ານ',
    qrRequiredError: 'ກະລຸນາອັບໂຫຼດ ຫຼື ເລືອກຮູບ QR Code ຮັບເງິນກ່ອນ',
    qrUploadError: 'ອັບໂຫຼດຮູບ QR Code ບໍ່ສຳເລັດ',
    adminPasswordStepTitle: 'ຂັ້ນຕອນ 4: ຢືນຢັນລະຫັດຜ່ານແອັດມິນກ່ອນບັນທຶກ *',
    adminPasswordStepSubtitle:
      'ເພື່ອຄວາມປອດໄພ ຕ້ອງປ້ອນລະຫັດຜ່ານແອັດມິນທຸກຄັ້ງກ່ອນຜູກ ຫຼື ປ່ຽນບັນຊີຮັບເງິນ',
    adminPasswordPlaceholder: 'ປ້ອນລະຫັດຜ່ານແອັດມິນ',
    verifyAdminPasswordBtn: 'ຢືນຢັນລະຫັດຜ່ານ',
    verifyingPasswordBtn: 'ກຳລັງກວດສອບ...',
    adminPasswordVerifiedOk: 'ຢືນຢັນລະຫັດຜ່ານແອັດມິນຜ່ານແລ້ວ — ສາມາດກົດບັນທຶກໄດ້',
    confirmSaveAccountBtn: 'ຢືນຢັນຜູກບັນຊີ & QR Code ຫຼັກ',
    activeQrPreviewLabel: 'QR Code ທີ່ສະແດງໃຫ້ລູກຄ້າທຸກການຊຳລະ',
    bankSavedSuccess: 'ບັນທຶກບັນຊີຮັບເງິນຫຼັກ ແລະ QR Code ຮຽບຮ້ອຍແລ້ວ',
    pendingPaymentsTitle: 'ແຈ້ງເຕືອນລູກຄ້າກົດຊຳລະ QR · ກຳລັງລໍຖ້າການອະນຸມັດຈາກທ່ານ',
    pendingPaymentsSubtitle:
      'ທັນທີທີ່ລູກຄ້າກົດຊຳລະເງິນຂຶ້ນ QR Code ລາຍການຈະເດັ້ງຂຶ້ນທີ່ນີ້ທັນທີ — ກົດອະນຸມັດເພື່ອຮັບຍອດເຂົ້າສະຫຼຸບລາຍຮັບ-ລາຍຈ່າຍ ຫຼື ກົດປະຕິເສດ',
    noPendingPayments: 'ຍັງບໍ່ມີລາຍການລໍຖ້າການອະນຸມັດໃນຕອນນີ້',
    amountLabel: 'ຍອດໂອນ',
    confirmPaymentBtn: 'ອະນຸມັດ (ໄດ້ຮັບຍອດແລ້ວ)',
    approvePaymentBtn: 'ອະນຸມັດ (ໄດ້ຮັບຍອດແລ້ວ)',
    rejectPaymentBtn: 'ປະຕິເສດ (ຍັງບໍ່ໄດ້ຮັບຍອດ)',
    approvalAlertBannerTitle: 'ແຈ້ງເຕືອນ: ກຳລັງລໍຖ້າການອະນຸມັດຊຳລະເງິນຈາກທ່ານ',
    approvalAlertBannerSubtitle:
      'ລູກຄ້າກົດຊຳລະເງິນຂຶ້ນ QR Code ແລ້ວ — ກົດ "ອະນຸມັດ" ເມື່ອໄດ້ຮັບຍອດເງິນ ຫຼື ກົດ "ປະຕິເສດ" ເພື່ອແຈ້ງລູກຄ້າວ່າຍັງບໍ່ໄດ້ຮັບຍອດ',
    waitingAdminApprovalBadge: 'ກຳລັງລໍຖ້າການອະນຸມັດຈາກທ່ານ',
    rejectedNotReceivedBadge: 'ປະຕິເສດແລ້ວ · ຍັງບໍ່ໄດ້ຮັບຍອດ',
    rejectedAtPrefix: 'ປະຕິເສດເມື່ອ:',
    slipAttachedBadge: 'ແນບສະລິບແລ້ວ',
    awaitingTransferBadge: 'ລູກຄ້າກຳລັງເປີດ QR ຊຳລະເງິນ',
    gmailAlertSentBadge: 'ແຈ້ງເຕືອນ Gmail ແລ້ວ',
    paidOrdersTitle: 'ອໍເດີ້ທີ່ຊຳລະແລ້ວ & ອັບເດດສະຖານະຈັດສົ່ງ',
    noPaidOrders: 'ຍັງບໍ່ມີອໍເດີ້ທີ່ຊຳລະເງິນແລ້ວ',
    updateOrderAriaPrefix: 'ອັບເດດສະຖານະອໍເດີ້',
    openFinanceApprovalTabBtn: 'ໄປໜ້າລາຍຮັບ-ລາຍຈ່າຍ & ອະນຸມັດ',
    bankNotBoundBadge: 'ຍັງບໍ່ໄດ້ຜູກບັນຊີ',
    bankNotBoundWarning:
      'ຍັງບໍ່ໄດ້ຜູກຊື່ບັນຊີ ແລະ ເລກບັນຊີແທ້ຂອງແອັດມິນ — ກະລຸນາກົດປຸ່ມດ້ານລຸ່ມເພື່ອຜູກບັນຊີທະນາຄານຂອງທ່ານ ແລ້ວລະບົບຈະສະແດງສະເພາະບັນຊີຂອງທ່ານໃນໜ້າ QR ລູກຄ້າ',

    financeSummaryTitle: 'ສະຫຼຸບລາຍຮັບ-ລາຍຈ່າຍອັດຕະໂນມັດ (ຫຼັງອະນຸມັດຍອດ)',
    financeSummarySubtitle:
      'ທຸກບິນທີ່ທ່ານກົດອະນຸມັດຈະຖືກສະຫຼຸບເປັນລາຍຮັບອັດຕະໂນມັດ (ແຍກຄ່າສິນຄ້າ ຄ່າບໍລິການລະບົບ ຄ່າຈັດສົ່ງ) ພ້ອມບັນທຶກຄ່າໃຊ້ຈ່າຍຂອງລະບົບແອັດມິນ',
    totalIncomeLabel: 'ລາຍຮັບລວມ (ອະນຸມັດແລ້ວ)',
    totalExpenseLabel: 'ລາຍຈ່າຍລວມ (ຄ່າໃຊ້ຈ່າຍ)',
    netBalanceLabel: 'ຍອດຄົງເຫຼືອສຸດທິ',
    approvedBillsCountLabel: 'ບິນທີ່ອະນຸມັດແລ້ວ',
    incomeProductSalesLabel: 'ຍອດຂາຍສິນຄ້າ',
    incomeSystemFeeLabel: 'ຄ່າບໍລິການລະບົບ',
    incomeShippingFeeLabel: 'ຄ່າຈັດສົ່ງທີ່ລູກຄ້າຈ່າຍ',
    addExpenseTitle: 'ບັນທຶກລາຍຈ່າຍ / ຄ່າໃຊ້ຈ່າຍຜ່ານລະບົບແອັດມິນ',
    expenseTitlePlaceholder: 'ຊື່ລາຍການລາຍຈ່າຍ ເຊັ່ນ ໂອນຈ່າຍຮ້ານຄ້າ, ຄ່າຂົນສົ່ງພັດສະດຸ, ຄ່າກ່ອງແພັກ...',
    expenseAmountPlaceholder: 'ຈຳນວນເງິນ (ກີບ)',
    expenseNotePlaceholder: 'ໝາຍເຫດເພີ່ມເຕີມ (ຖ້າມີ) ເຊັ່ນ ເລກບິນອ້າງອີງ',
    expenseCategoryLabel: 'ໝວດໝູ່ລາຍຈ່າຍ',
    expenseCatShipping: 'ຄ່າຂົນສົ່ງ / ຈັດສົ່ງ',
    expenseCatSupplier: 'ໂອນຈ່າຍຮ້ານຄ້າ / ຕົ້ນທຶນສິນຄ້າ',
    expenseCatPackaging: 'ຄ່າແພັກ / ກ່ອງ / ອຸປະກອນ',
    expenseCatMarketing: 'ຄ່າໂຄສະນາ / ໂປຣໂມຊັນ',
    expenseCatOther: 'ຄ່າໃຊ້ຈ່າຍອື່ນໆ',
    addExpenseBtn: 'ບັນທຶກລາຍຈ່າຍ',
    expenseValidationError: 'ກະລຸນາປ້ອນຊື່ລາຍການ ແລະ ຈຳນວນເງິນລາຍຈ່າຍໃຫ້ຖືກຕ້ອງ',
    expenseAddedSuccess: 'ບັນທຶກລາຍຈ່າຍເຂົ້າຕາຕະລາງສະຫຼຸບແລ້ວ',
    ledgerTitle: 'ລາຍການສະຫຼຸບລາຍຮັບ-ລາຍຈ່າຍທັງໝົດ',
    ledgerFilterAll: 'ທັງໝົດ',
    ledgerFilterIncome: 'ສະເພາະລາຍຮັບ',
    ledgerFilterExpense: 'ສະເພາະລາຍຈ່າຍ',
    ledgerEmpty: 'ຍັງບໍ່ມີລາຍການລາຍຮັບ ຫຼື ລາຍຈ່າຍໃນຕອນນີ້',
    ledgerIncomeTag: 'ລາຍຮັບ · ອະນຸມັດແລ້ວ',
    ledgerExpenseTag: 'ລາຍຈ່າຍ',
    deleteExpenseAria: 'ລຶບລາຍການລາຍຈ່າຍນີ້',
    billsUnit: 'ບິນ',

    workspaceTitle: 'ເຊື່ອມຕໍ່ບັນຊີ Google Sheets & Gmail',
    workspaceSubtitle:
      'ຊິງຄ໌ຂໍ້ມູນລູກຄ້າ ທີ່ຢູ່ ສິນຄ້າ ແລະ ຄຳສັ່ງຊື້ກັບ Google Sheets ພ້ອມແຈ້ງເຕືອນເຂົ້າ Gmail',
    logoutShortBtn: 'ອອກ',
    workspaceConnectHint:
      'ກົດປຸ່ມ Sign in with Google ເພື່ອສ້າງ ຫຼື ເຊື່ອມຕໍ່ສະເປຣດຊີດ 4 ແທັບ (Customers, Addresses, Products, Orders) ແລະ ສົ່ງອີເມວແຈ້ງເຕືອນເຂົ້າ Gmail',
    connectingGoogle: 'ກຳລັງເຊື່ອມຕໍ່...',
    signInWithGoogle: 'ເຂົ້າສູ່ລະບົບດ້ວຍ Google',
    connectedAs: 'ເຊື່ອມຕໍ່ແລ້ວ:',
    openSheetBtn: 'ເປີດຊີດ',
    pullProductsBtn: 'ດຶງສິນຄ້າຈາກ Google Sheets',
    pushProductsBtn: 'ບັນທຶກສິນຄ້າຂຶ້ນ Google Sheets',
    creatingSheet: 'ກຳລັງສ້າງ...',
    createNewSheetBtn: 'ສ້າງ Google Sheet ໃໝ່ (4 ແທັບ)',
    sheetUrlPlaceholder: 'ຫຼື ວາງລິ້ງ / ID ຊີດທີ່ມີຢູ່ແລ້ວ',
    connectBtn: 'ເຊື່ອມຕໍ່',
    gmailNotifyLabel: 'ອີເມວ Gmail ສຳລັບຮັບແຈ້ງເຕືອນຄຳສັ່ງຊື້',
    saveBtn: 'ບັນທຶກ',
    sheetCustomersTitle: 'ລາຍຊື່ລູກຄ້າໃນ Google Sheets',
    reloadBtn: 'ໂຫຼດໃໝ່',
    noSheetCustomers: 'ຍັງບໍ່ມີຂໍ້ມູນລູກຄ້າທີ່ຊິງຄ໌ໃນ Google Sheets ຫຼື ຍັງບໍ່ໄດ້ເຊື່ອມຕໍ່ຊີດ',
    colCode: 'ລະຫັດ',
    colCustomerName: 'ຊື່ລູກຄ້າ',
    colPhone: 'ເບີໂທ',
    colStatus: 'ສະຖານະ',

    orderSearchTitle: 'ຄົ້ນຫາເລກສິນຄ້າ ແລະ ປະຫວັດການສັ່ງຊື້ຂອງລູກຄ້າ',
    orderSearchSubtitle:
      'ພິມເລກສິນຄ້າ (SKU) ເລກບິນ ຊື່ຮ້ານ ຫຼື ຂໍ້ມູນລູກຄ້າ ເພື່ອເບິ່ງບິນ ຈຳນວນສິນຄ້າ ແຊັດກັບຮ້ານ ແລະ ແກ້ໄຂສະຖານະສຳເລັດ/ຍົກເລີກຍ້ອນຫຼັງ',
    orderSummaryAll: 'ທັງໝົດ',
    orderSummaryDone: 'ສຳເລັດ',
    orderSummaryCancelled: 'ຍົກເລີກ',
    orderSearchPlaceholder:
      'ຄົ້ນຫາເລກສິນຄ້າ ເຊັ່ນ MS-CLT-001, ເລກບິນ, ຊື່ລູກຄ້າ, ເບີໂທ ຫຼື ຊື່ຮ້ານຄ້າ',
    clearSearchAria: 'ລ້າງຄຳຄົ້ນຫາ',
    filterAll: 'ທັງໝົດ',
    filterPending: 'ລໍຖ້າຊຳລະ',
    filterActive: 'ກຳລັງສົ່ງ',
    filterCompleted: 'ສຳເລັດ',
    filterCancelled: 'ຍົກເລີກ',
    stagePending: 'ລໍຖ້າຊຳລະເງິນ',
    stagePaid: 'ຊຳລະແລ້ວ',
    stagePacking: 'ກຳລັງແພັກສິນຄ້າ',
    stageShipping: 'ກຳລັງຈັດສົ່ງ',
    stageDelivered: 'ສຳເລັດແລ້ວ',
    stageCancelled: 'ຍົກເລີກແລ້ວ',
    noOrdersYet: 'ຍັງບໍ່ມີປະຫວັດການສັ່ງຊື້ໃນລະບົບ',
    noOrdersMatched: 'ບໍ່ພົບປະຫວັດການສັ່ງຊື້ທີ່ຕົງກັບເລກສິນຄ້າ ຫຼື ຄຳຄົ້ນຫານີ້',
    showAllOrdersBtn: 'ສະແດງອໍເດີ້ທັງໝົດ',
    storeLabel: 'ຮ້ານຄ້າ:',
    totalQtyLabel: 'ຈຳນວນລວມ:',
    piecesUnit: 'ຊິ້ນ',
    carrierLabel: 'ຂົນສົ່ງ:',
    viewReceiptBtn: 'ເບິ່ງບິນໃບເສັດ',
    viewChatBtn: 'ເບິ່ງແຊັດຮ້ານ-ລູກຄ້າ',
    colSku: 'ເລກສິນຄ້າ (SKU)',
    colProductOption: 'ຊື່ສິນຄ້າ & ຕົວເລືອກ',
    colStore: 'ຮ້ານຄ້າ',
    colQty: 'ຈຳນວນ',
    colTotal: 'ຍອດລວມ',
    adminNotePlaceholder: 'ໝາຍເຫດແອັດມິນ (ເຊັ່ນ ແກ້ໄຂຍ້ອນຫຼັງ / ເຫດຜົນຍົກເລີກ)',
    shippingStatusAriaPrefix: 'ສະຖານະຂົນສົ່ງອໍເດີ້',
    confirmPaidShortBtn: 'ຢືນຢັນຊຳລະແລ້ວ',
    markCompletedRetroBtn: 'ແກ້ໄຂເປັນສຳເລັດຍ້ອນຫຼັງ',
    markCancelledRetroBtn: 'ແກ້ໄຂເປັນຍົກເລີກຍ້ອນຫຼັງ',
    markedCompletedAt: 'ບັນທຶກສຳເລັດເມື່ອ:',
    markedCancelledAt: 'ບັນທຶກຍົກເລີກເມື່ອ:',
    adminNoteLabel: 'ໝາຍເຫດແອັດມິນ:',
    chatHeaderPrefix: 'ແຊັດລະຫວ່າງຮ້ານຄ້າ &',
    chatBillLabel: 'ບິນ',
    closeChatAria: 'ປິດໜ້າຕ່າງແຊັດ',
    noChatYet: 'ຍັງບໍ່ມີຂໍ້ຄວາມແຊັດລະຫວ່າງຮ້ານຄ້າກັບລູກຄ້າລາຍນີ້',
    noChatHint: 'ທ່ານສາມາດພິມຂໍ້ຄວາມດ້ານລຸ່ມເພື່ອຕອບກັບລູກຄ້າໃນນາມຮ້ານຄ້າໄດ້ທັນທີ',
    storeAdminSenderFallback: 'ຮ້ານຄ້າ / ແອັດມິນ',
    chatReplyPlaceholder: 'ພິມຂໍ້ຄວາມຕອບກັບລູກຄ້າໃນນາມຮ້ານຄ້າ...',
    sendMessageBtn: 'ສົ່ງຂໍ້ຄວາມ',

    storeSearchTitle: 'ຄົ້ນຫາຮ້ານຄ້າເພື່ອແກ້ໄຂ',
    storeSearchSubtitle:
      'ພິມຊື່ຮ້ານຄ້າແລ້ວແຕະເລືອກຮ້ານ ເພື່ອແກ້ໄຂຊື່ ໂລໂກ້ ໂປຣໂມຊັນ ແລະ ສິນຄ້າໃນຮ້ານ',
    storeSearchPlaceholder: 'ພິມຊື່ຮ້ານຄ້າ ເຊັ່ນ Vientiane, Champa...',
    clearStoreSearchAria: 'ລ້າງຊື່ຮ້ານ',
    noStoreMatched: 'ບໍ່ພົບຮ້ານຄ້າທີ່ຕົງກັບ',
    productsCountUnit: 'ສິນຄ້າ',
    hasPromoShort: 'ມີໂປຣ',
    editStoreTitlePrefix: 'ແກ້ໄຂຮ້ານຄ້າ:',
    saveStoreBtn: 'ບັນທຶກຂໍ້ມູນຮ້ານຄ້າ',
    storeNameLabel: 'ຊື່ຮ້ານຄ້າ *',
    storeNamePlaceholder: 'ຊື່ຮ້ານຄ້າ',
    storeLogoLabel: 'ໂລໂກ້ຮ້ານຄ້າ (ອັບໂຫຼດຮູບ ຫຼື ວາງລິ້ງຮູບ)',
    uploadLogoBtn: 'ອັບໂຫຼດໂລໂກ້',
    logoUploadedPlaceholder: 'ອັບໂຫຼດຮູບໂລໂກ້ແລ້ວ',
    logoUrlPlaceholder: 'ຫຼື ວາງ URL ໂລໂກ້ https://...',
    removeLogoTitle: 'ລຶບໂລໂກ້',
    promoSettingsTitle: 'ຕັ້ງຄ່າໂປຣໂມຊັນຮ້ານຄ້າ (ວັນເລີ່ມຕົ້ນ – ວັນສິ້ນສຸດ)',
    promoWaiting: 'ລໍຖ້າເລີ່ມໂປຣໂມຊັນ',
    promoExpired: 'ໝົດເຂດແລ້ວ',
    promoActive: 'ກຳລັງຈັດໂປຣໂມຊັນ',
    promoTitleLabel: 'ຊື່ / ລາຍລະອຽດໂປຣໂມຊັນ',
    promoTitlePlaceholder: 'ເຊັ່ນ ຫຼຸດທັງຮ້ານ 30% ຫຼື ຊື້ 1 ແຖມ 1',
    promoStartLabel: 'ວັນເລີ່ມຕົ້ນໂປຣໂມຊັນ',
    promoEndLabel: 'ວັນສິ້ນສຸດໂປຣໂມຊັນ',
    promoDiscountLabel: 'ສ່ວນຫຼຸດໂປຣໂມຊັນ (%)',
    promoDiscountPlaceholder: 'ເຊັ່ນ 30',
    promoSlideHint:
      'ຕັ້ງສ່ວນຫຼຸດ 30% ຂຶ້ນໄປ ລະບົບຈະດຶງຂຶ້ນໜ້າສະໄລ້ໜ້າຫຼັກອັດຕະໂນມັດ (ສູງສຸດ 10 ຮູບ / 15 ນາທີ ໝູນວຽນ 24 ຊົ່ວໂມງ)',
    promoSlideActiveTag: 'ຂຶ້ນໜ້າສະໄລ້ອັດຕະໂນມັດ',
    defaultStorePromoTitle: 'ໂປຣໂມຊັນພິເສດປະຈຳຮ້ານ',
    logoUploadError: 'ອັບໂຫຼດໂລໂກ້ບໍ່ສຳເລັດ',
    logoInvalidUrlError: 'ລິ້ງໂລໂກ້ຮ້ານບໍ່ຖືກຕ້ອງ ກະລຸນາໃຊ້ລິ້ງ https:// ຫຼື ອັບໂຫຼດຮູບພາບ',
    productImageUploadError: 'ອັບໂຫຼດຮູບສິນຄ້າບໍ່ສຳເລັດ',
    extraImageUploadError: 'ອັບໂຫຼດຮູບເພີ່ມເຕີມບໍ່ສຳເລັດ',
    storeSavedFeedback: (storeName) =>
      `ບັນທຶກຂໍ້ມູນຮ້ານ "${storeName}" ແລະ ໂປຣໂມຊັນຮຽບຮ້ອຍແລ້ວ`,
    productAddedFeedback: (prodName, storeName) =>
      `ເພີ່ມສິນຄ້າ "${prodName}" ເຂົ້າສູ່ຮ້ານ ${storeName} ແລ້ວ`,
    storeProductsTitle: (storeName, count) => `ສິນຄ້າໃນຮ້ານ ${storeName} (${count})`,
    storeProductsSubtitle:
      'ເພີ່ມສິນຄ້າໃໝ່ ເພີ່ມຮູບສິນຄ້າ ເພີ່ມໄຊສ໌/ຂະໜາດ ແກ້ໄຂລາຄາ ເພີ່ມ-ລົດຈຳນວນສະຕັອກ ແລ້ວກົດບັນທຶກ',
    addNewProductBtn: 'ເພີ່ມສິນຄ້າໃໝ່ໃນຮ້ານນີ້',
    addNewProductFormTitle: (storeName) => `ເພີ່ມສິນຄ້າໃໝ່ເຂົ້າສູ່ຮ້ານ ${storeName}`,
    skuPlaceholder: 'ເລກສິນຄ້າ (SKU) ເຊັ່ນ MS-NEW-01',
    productNamePlaceholder: 'ຊື່ສິນຄ້າ *',
    priceKipLabel: 'ລາຄາ (ກີບ) *',
    stockQtyLabel: 'ຈຳນວນສະຕັອກ *',
    discountPercentLabel: 'ສ່ວນຫຼຸດ (%)',
    promoTextLabel: 'ຂໍ້ຄວາມໂປຣໂມຊັນ',
    defaultNewProdPromo: 'ໂປຣໂມຊັນພິເສດຈາກຮ້ານ',
    productDescPlaceholder: 'ລາຍລະອຽດສິນຄ້າ (ເຊັ່ນ ວັດສະດຸ ເນື້ອຜ້າ ວິທີໃຊ້ງານ)',
    productPhotosTitle: 'ຮູບພາບສິນຄ້າ (ຮູບຫຼັກ ແລະ ຮູບເພີ່ມເຕີມ)',
    mainPhotoAlt: 'ຮູບສິນຄ້າຫຼັກ',
    mainPhotoTag: 'ຮູບຫຼັກ',
    extraPhotoAlt: 'ຮູບເພີ່ມເຕີມ',
    changeMainPhotoBtn: 'ປ່ຽນຮູບຫຼັກ',
    addExtraPhotosBtn: 'ເພີ່ມຮູບສິນຄ້າ',
    removeExtraPhotoAria: 'ລຶບຮູບເພີ່ມເຕີມ',
    sizesTitle: 'ໄຊສ໌ / ຂະໜາດສິນຄ້າ',
    newSizeLabelPlaceholder: 'ຊື່ໄຊສ໌ ເຊັ່ນ XL, 1000ml',
    newSizeDimPlaceholder: 'ຂະໜາດ ເຊັ່ນ ເອິກ 46 ນິ້ວ',
    newSizeDeltaPlaceholder: 'ບວກລາຄາເພີ່ມ (ກີບ)',
    defaultSizeDim: 'ຂະໜາດມາດຕະຖານ',
    addSizeBtn: '+ ເພີ່ມໄຊສ໌/ຂະໜາດ',
    cancelBtn: 'ຍົກເລີກ',
    saveNewProductBtn: 'ບັນທຶກເພີ່ມສິນຄ້າ',
    noProductsInStore:
      'ຍັງບໍ່ມີສິນຄ້າໃນຮ້ານນີ້ ກົດປຸ່ມ "ເພີ່ມສິນຄ້າໃໝ່ໃນຮ້ານນີ້" ດ້ານເທິງເພື່ອເລີ່ມຕົ້ນ',
    sizesUnit: 'ໄຊສ໌/ຂະໜາດ',
    photosUnit: 'ຮູບ',
    stockPrefix: 'ຄັງ',
    decreaseStockAria: 'ລົດຈຳນວນສະຕັອກ',
    increaseStockAria: 'ເພີ່ມຈຳນວນສະຕັອກ',
    closeEditorBtn: 'ປິດໜ້າແກ້ໄຂ',
    editProductBtn: 'ແກ້ໄຂສິນຄ້າ / ຮູບ / ໄຊສ໌',
    skuLabel: 'ເລກສິນຄ້າ (SKU)',
    productNameLabel: 'ຊື່ສິນຄ້າ',
    promoBadgeLabel: 'ປ້າຍໂປຣໂມຊັນສິນຄ້າ',
    managePhotosTitle: 'ຈັດການຮູບສິນຄ້າ (ປ່ຽນຮູບຫຼັກ / ເພີ່ມຮູບເພີ່ມເຕີມ)',
    addSizesTitle: 'ເພີ່ມໄຊສ໌ / ເພີ່ມຂະໜາດ',
    sizeShortPlaceholder: 'ໄຊສ໌',
    dimShortPlaceholder: 'ຂະໜາດ (ຊມ./ນິ້ວ)',
    deltaShortPlaceholder: '+ລາຄາເພີ່ມ',
    removeSizeAria: 'ລຶບໄຊສ໌ນີ້',
    editSizeLabelPlaceholder: 'ໄຊສ໌ໃໝ່ ເຊັ່ນ XXL, 1L',
    editSizeDimPlaceholder: 'ຂະໜາດ ເຊັ່ນ 48 × 35 cm',
    editSizeDeltaPlaceholder: 'ລາຄາບວກເພີ່ມ (ກີບ)',
    productSavedInline: 'ບັນທຶກການແກ້ໄຂສິນຄ້ານີ້ຮຽບຮ້ອຍແລ້ວ',
    productSaveHint: 'ກົດບັນທຶກເພື່ອອັບເດດຂໍ້ມູນສິນຄ້າຂຶ້ນໜ້າຮ້ານທັນທີ',
    saveProductEditBtn: 'ບັນທຶກການແກ້ໄຂສິນຄ້າ',
    readyToShipDefault: 'ພ້ອມຈັດສົ່ງ',
    qualityProductFromStore: (storeName) => `ສິນຄ້າຄຸນນະພາບຈາກຮ້ານ ${storeName}`,

    customersTitle: (count) => `ຂໍ້ມູນລູກຄ້າທີ່ລົງທະບຽນທັງໝົດ (${count} ບັນຊີ)`,
    customersSubtitle:
      'ກວດສອບເລກໂປຣໄຟລ໌ໄອດີ ຊື່ບັນຊີ ເບີໂທລະສັບ ບັນຊີທະນາຄານທີ່ຜູກກັບໂປຣໄຟລ໌ ແລະ ຈັດການລະຫັດຜ່ານຂອງລູກຄ້າ',
    customersSearchPlaceholder:
      'ຄົ້ນຫາຊື່ລູກຄ້າ, ເລກໂປຣໄຟລ໌ໄອດີ (Profile ID), ເບີໂທ ຫຼື ຊື່ບັນຊີທະນາຄານທີ່ຜູກໄວ້',
    noCustomersYet: 'ຍັງບໍ່ມີລູກຄ້າທີ່ລົງທະບຽນໃນລະບົບ',
    noCustomersMatched: 'ບໍ່ພົບຂໍ້ມູນລູກຄ້າທີ່ຕົງກັບຄຳຄົ້ນຫາ',
    colProfileAccount: 'ໂປຣໄຟລ໌ & ຊື່ບັນຊີ',
    colProfileId: 'ເລກໂປຣໄຟລ໌ໄອດີ',
    colCustomerPhone: 'ເບີໂທລະສັບ',
    colAccountPassword: 'ລະຫັດຜ່ານບັນຊີ',
    colLinkedAccounts: 'ບັນຊີທີ່ຜູກກັບໂປຣໄຟລ໌',
    colOrdersSpent: 'ອໍເດີ້ / ຍອດຊື້',
    registeredPrefix: 'ສະໝັກ:',
    syncedFromSheet: 'ຊິງຄ໌ຈາກຊີດ',
    hidePasswordTitle: 'ເຊື່ອງລະຫັດຜ່ານ',
    showPasswordTitle: 'ສະແດງລະຫັດຜ່ານ',
    resetPasswordTitle: 'ຕັ້ງລະຫັດຜ່ານໃໝ່ໃຫ້ລູກຄ້າ',
    resetPasswordBtn: 'ຕັ້ງລະຫັດໃໝ່',
    passwordUpdatedInline: 'ອັບເດດລະຫັດຜ່ານໃໝ່ແລ້ວ',
    newPasswordPlaceholder: 'ລະຫັດໃໝ່ (4+ ຕົວ)',
    noLinkedBank: 'ຍັງບໍ່ໄດ້ຜູກບັນຊີທະນາຄານ',
    ordersUnit: 'ອໍເດີ້',
    viewOrderHistoryBtn: 'ເບິ່ງປະຫວັດຊື້',

    toastStoreSaved: (name) => `ບັນທຶກຂໍ້ມູນຮ້ານຄ້າ "${name}" ຮຽບຮ້ອຍແລ້ວ`,
    toastProductUpdated: (name) => `ອັບເດດສິນຄ້າ "${name}" ຮຽບຮ້ອຍແລ້ວ`,
    toastProductAdded: (name) => `ເພີ່ມສິນຄ້າໃໝ່ "${name}" ຮຽບຮ້ອຍແລ້ວ`,
    toastOrderCompleted: (orderId) => `ແກ້ໄຂສະຖານະບິນ #${orderId} ເປັນ "ສຳເລັດ" ຍ້ອນຫຼັງແລ້ວ`,
    toastOrderCancelled: (orderId) => `ແກ້ໄຂສະຖານະບິນ #${orderId} ເປັນ "ຍົກເລີກ" ຍ້ອນຫຼັງແລ້ວ`,
    toastPasswordReset: (customerId) => `ອັບເດດລະຫັດຜ່ານໃໝ່ໃຫ້ບັນຊີ ${customerId} ຮຽບຮ້ອຍແລ້ວ`,
    toastBankSaved: 'ບັນທຶກຂໍ້ມູນບັນຊີທະນາຄານແລ້ວ',
    toastPaymentConfirmed: (orderId) => `ອະນຸມັດຍອດເງິນເຂົ້າສຳລັບ #${orderId} ແລ້ວ`,
    toastPaymentRejected: (orderId) =>
      `ປະຕິເສດ #${orderId} ແລ້ວ — ລະບົບແຈ້ງລູກຄ້າວ່າ "ຍັງບໍ່ໄດ້ຮັບຍອດເງິນ"`,
    toastOrderStatusUpdated: (orderId, status) => `ອັບເດດສະຖານະ #${orderId} ເປັນ "${status}" ແລ້ວ`,
  },

  th: {
    controlCenterLabel: 'ศูนย์ควบคุมระบบหลังบ้าน',
    controlCenterTitle: 'เลือกเมนูจัดการออเดอร์ ร้านค้า และลูกค้า',
    statOrders: 'ออเดอร์',
    statStores: 'ร้านค้า',
    statProducts: 'สินค้า',
    statMembers: 'สมาชิก',
    tabOrders: 'ค้นหาเลขสินค้า & ประวัติสั่งซื้อ',
    tabStores: 'จัดการร้านค้า & สินค้า',
    tabCustomers: 'ข้อมูลลูกค้าที่ลงทะเบียน',
    tabPayments: 'รายรับ-รายจ่าย & อนุมัติยอด',
    tabWorkspace: 'Google Sheets & Gmail',

    bankConnectTitle: 'บัญชีรับและจ่ายของแอดมิน (1 บัญชีหลัก)',
    bankConnectSubtitle:
      'ผูกได้เพียง 1 บัญชีหลัก — ชื่อบัญชี เลขบัญชี และ QR Code ที่คุณผูกนี้เท่านั้นที่จะโชว์ให้ลูกค้าทุกครั้งที่กดชำระเงิน',
    singleAccountLimitBadge: 'ผูกได้สูงสุด 1/1 บัญชี',
    singleAccountLimitNotice:
      'ระบบแอดมินรองรับบัญชีรับเงินหลักเพียง 1 บัญชีเท่านั้น ทุกครั้งที่ผูกหรือเปลี่ยนบัญชีต้องใส่รหัสผ่านแอดมินยืนยันเสมอ',
    editReceivingAccountBtn: 'ผูก / แก้ไขบัญชีรับเงิน & QR Code',
    selectBankStepTitle: 'ขั้นตอน 1: เลือกธนาคารที่ต้องการผูก',
    backBtn: 'ย้อนกลับ',
    accountNameLabel: 'ชื่อบัญชีธนาคาร (ห้ามใส่ตัวเลข) *',
    accountNamePlaceholder: 'กรอกชื่อบัญชีจริงของคุณ',
    accountNameNoDigitsError: 'ชื่อบัญชีต้องเป็นตัวอักษรเท่านั้น ห้ามมีตัวเลข',
    accountNumberLabel: 'เลขบัญชีธนาคาร (ตัวเลขอย่างน้อย 6 หลัก) *',
    accountNumberPlaceholder: 'กรอกเลขบัญชีจริงของคุณ',
    accountNumberDigitsOnlyError: 'เลขบัญชีต้องเป็นตัวเลขเท่านั้น',
    accountNumberMinLengthError: 'กรุณากรอกเลขบัญชีอย่างน้อย 6 หลัก',
    qrStepTitle: 'ขั้นตอน 3: อัปโหลดรูป QR Code รับเงิน *',
    qrStepSubtitle:
      'รูป QR นี้จะแสดงให้ลูกค้าทุกการชำระเงินพร้อมชื่อบัญชี เลขบัญชี และยอดรวมที่ต้องจ่าย',
    uploadQrBtn: 'อัปโหลดรูป QR ใหม่',
    useDefaultQrBtn: 'ใช้รูป LAO QR หลักของร้าน',
    qrRequiredError: 'กรุณาอัปโหลดหรือเลือกรูป QR Code รับเงินก่อน',
    qrUploadError: 'อัปโหลดรูป QR Code ไม่สำเร็จ',
    adminPasswordStepTitle: 'ขั้นตอน 4: ยืนยันรหัสผ่านแอดมินก่อนบันทึก *',
    adminPasswordStepSubtitle:
      'เพื่อความปลอดภัย ต้องกรอกรหัสผ่านแอดมินทุกครั้งก่อนผูกหรือเปลี่ยนบัญชีรับเงิน',
    adminPasswordPlaceholder: 'กรอกรหัสผ่านแอดมิน',
    verifyAdminPasswordBtn: 'ยืนยันรหัสผ่าน',
    verifyingPasswordBtn: 'กำลังตรวจสอบ...',
    adminPasswordVerifiedOk: 'ยืนยันรหัสผ่านแอดมินผ่านแล้ว — สามารถกดบันทึกได้',
    confirmSaveAccountBtn: 'ยืนยันผูกบัญชี & QR Code หลัก',
    activeQrPreviewLabel: 'QR Code ที่แสดงให้ลูกค้าทุกการชำระเงิน',
    bankSavedSuccess: 'บันทึกบัญชีรับเงินหลักและ QR Code เรียบร้อยแล้ว',
    pendingPaymentsTitle: 'แจ้งเตือนลูกค้ากดชำระ QR · กำลังรอการอนุมัติจากคุณ',
    pendingPaymentsSubtitle:
      'ทันทีที่ลูกค้ากดชำระเงินขึ้น QR Code รายการจะเด้งขึ้นที่นี่ทันที — กดอนุมัติเพื่อรับยอดเข้าสรุปรายรับ-รายจ่าย หรือกดปฏิเสธ',
    noPendingPayments: 'ยังไม่มีรายการรอการอนุมัติในขณะนี้',
    amountLabel: 'ยอดโอน',
    confirmPaymentBtn: 'อนุมัติ (ได้รับยอดแล้ว)',
    approvePaymentBtn: 'อนุมัติ (ได้รับยอดแล้ว)',
    rejectPaymentBtn: 'ปฏิเสธ (ยังไม่ได้รับยอด)',
    approvalAlertBannerTitle: 'แจ้งเตือน: กำลังรอการอนุมัติชำระเงินจากคุณ',
    approvalAlertBannerSubtitle:
      'ลูกค้ากดชำระเงินขึ้น QR Code แล้ว — กด "อนุมัติ" เมื่อได้รับยอดเงิน หรือกด "ปฏิเสธ" เพื่อแจ้งลูกค้าว่ายังไม่ได้รับยอด',
    waitingAdminApprovalBadge: 'กำลังรอการอนุมัติจากคุณ',
    rejectedNotReceivedBadge: 'ปฏิเสธแล้ว · ยังไม่ได้รับยอด',
    rejectedAtPrefix: 'ปฏิเสธเมื่อ:',
    slipAttachedBadge: 'แนบสลิปแล้ว',
    awaitingTransferBadge: 'ลูกค้ากำลังเปิด QR ชำระเงิน',
    gmailAlertSentBadge: 'แจ้งเตือน Gmail แล้ว',
    paidOrdersTitle: 'ออเดอร์ที่ชำระแล้ว & อัปเดตสถานะจัดส่ง',
    noPaidOrders: 'ยังไม่มีออเดอร์ที่ชำระเงินแล้ว',
    updateOrderAriaPrefix: 'อัปเดตสถานะออเดอร์',
    openFinanceApprovalTabBtn: 'ไปหน้ารายรับ-รายจ่าย & อนุมัติ',
    bankNotBoundBadge: 'ยังไม่ได้ผูกบัญชี',
    bankNotBoundWarning:
      'ยังไม่ได้ผูกชื่อบัญชีและเลขบัญชีจริงของแอดมิน — กรุณากดปุ่มด้านล่างเพื่อผูกบัญชีธนาคารของคุณ ระบบจะโชว์เฉพาะบัญชีที่คุณผูกในหน้า QR ลูกค้าเท่านั้น',

    financeSummaryTitle: 'สรุปรายรับ-รายจ่ายอัตโนมัติ (หลังอนุมัติยอด)',
    financeSummarySubtitle:
      'ทุกบิลที่คุณกดอนุมัติจะสรุปเป็นรายรับอัตโนมัติทันที (แยกค่าสินค้า ค่าบริการระบบ ค่าจัดส่ง) พร้อมบันทึกค่าใช้จ่ายต่างๆ ผ่านระบบแอดมินของคุณเอง',
    totalIncomeLabel: 'รายรับรวม (อนุมัติแล้ว)',
    totalExpenseLabel: 'รายจ่ายรวม (ค่าใช้จ่าย)',
    netBalanceLabel: 'ยอดคงเหลือสุทธิ',
    approvedBillsCountLabel: 'บิลที่อนุมัติแล้ว',
    incomeProductSalesLabel: 'ยอดขายสินค้า',
    incomeSystemFeeLabel: 'ค่าบริการระบบ',
    incomeShippingFeeLabel: 'ค่าจัดส่งที่ลูกค้าจ่าย',
    addExpenseTitle: 'บันทึกรายจ่าย / ค่าใช้จ่ายผ่านระบบแอดมิน',
    expenseTitlePlaceholder: 'ชื่อรายการรายจ่าย เช่น โอนจ่ายร้านค้า, ค่าส่งพัสดุ, ค่ากล่องแพ็ค...',
    expenseAmountPlaceholder: 'จำนวนเงิน (กีบ)',
    expenseNotePlaceholder: 'หมายเหตุเพิ่มเติม (ถ้ามี) เช่น เลขบิลอ้างอิง',
    expenseCategoryLabel: 'หมวดหมู่รายจ่าย',
    expenseCatShipping: 'ค่าขนส่ง / จัดส่ง',
    expenseCatSupplier: 'โอนจ่ายร้านค้า / ต้นทุนสินค้า',
    expenseCatPackaging: 'ค่าแพ็ค / กล่อง / อุปกรณ์',
    expenseCatMarketing: 'ค่าโฆษณา / โปรโมชั่น',
    expenseCatOther: 'ค่าใช้จ่ายอื่นๆ',
    addExpenseBtn: 'บันทึกรายจ่าย',
    expenseValidationError: 'กรุณากรอกชื่อรายการและจำนวนเงินรายจ่ายให้ถูกต้อง',
    expenseAddedSuccess: 'บันทึกรายจ่ายเข้าตารางสรุปแล้ว',
    ledgerTitle: 'รายการสรุปรายรับ-รายจ่ายทั้งหมด',
    ledgerFilterAll: 'ทั้งหมด',
    ledgerFilterIncome: 'เฉพาะรายรับ',
    ledgerFilterExpense: 'เฉพาะรายจ่าย',
    ledgerEmpty: 'ยังไม่มีรายการรายรับหรือรายจ่ายในขณะนี้',
    ledgerIncomeTag: 'รายรับ · อนุมัติแล้ว',
    ledgerExpenseTag: 'รายจ่าย',
    deleteExpenseAria: 'ลบรายการรายจ่ายนี้',
    billsUnit: 'บิล',

    workspaceTitle: 'เชื่อมต่อบัญชี Google Sheets & Gmail',
    workspaceSubtitle:
      'ซิงก์ข้อมูลลูกค้า ที่อยู่ สินค้า และคำสั่งซื้อกับ Google Sheets พร้อมแจ้งเตือนเข้า Gmail',
    logoutShortBtn: 'ออก',
    workspaceConnectHint:
      'กดปุ่ม Sign in with Google เพื่อสร้างหรือเชื่อมต่อสเปรดชีต 4 แท็บ (Customers, Addresses, Products, Orders) และส่งอีเมลแจ้งเตือนเข้า Gmail',
    connectingGoogle: 'กำลังเชื่อมต่อ...',
    signInWithGoogle: 'Sign in with Google',
    connectedAs: 'เชื่อมต่อแล้ว:',
    openSheetBtn: 'เปิดชีต',
    pullProductsBtn: 'ดึงสินค้าจาก Google Sheets',
    pushProductsBtn: 'บันทึกสินค้าขึ้น Google Sheets',
    creatingSheet: 'กำลังสร้าง...',
    createNewSheetBtn: 'สร้าง Google Sheet ใหม่ (4 แท็บ)',
    sheetUrlPlaceholder: 'หรือวางลิงก์ / ID ชีตที่มีอยู่',
    connectBtn: 'เชื่อมต่อ',
    gmailNotifyLabel: 'อีเมล Gmail สำหรับรับแจ้งเตือนคำสั่งซื้อ',
    saveBtn: 'บันทึก',
    sheetCustomersTitle: 'รายชื่อลูกค้าใน Google Sheets',
    reloadBtn: 'โหลดใหม่',
    noSheetCustomers: 'ยังไม่มีข้อมูลลูกค้าที่ซิงก์ใน Google Sheets หรือยังไม่ได้เชื่อมต่อชีต',
    colCode: 'รหัส',
    colCustomerName: 'ชื่อลูกค้า',
    colPhone: 'เบอร์โทร',
    colStatus: 'สถานะ',

    orderSearchTitle: 'ค้นหาเลขสินค้าและประวัติการสั่งซื้อของลูกค้า',
    orderSearchSubtitle:
      'พิมพ์รหัสสินค้า (SKU) เลขบิล ชื่อร้าน หรือข้อมูลลูกค้า เพื่อดูบิล จำนวนสินค้า แชตกับร้าน และแก้ไขสถานะสำเร็จ/ยกเลิกย้อนหลัง',
    orderSummaryAll: 'ทั้งหมด',
    orderSummaryDone: 'สำเร็จ',
    orderSummaryCancelled: 'ยกเลิก',
    orderSearchPlaceholder:
      'ค้นหาเลขสินค้า เช่น MS-CLT-001, เลขบิล, ชื่อลูกค้า, เบอร์โทร หรือชื่อร้านค้า',
    clearSearchAria: 'ล้างคำค้นหา',
    filterAll: 'ทั้งหมด',
    filterPending: 'รอชำระ',
    filterActive: 'กำลังส่ง',
    filterCompleted: 'สำเร็จ',
    filterCancelled: 'ยกเลิก',
    stagePending: 'รอชำระเงิน',
    stagePaid: 'ชำระแล้ว',
    stagePacking: 'กำลังแพ็คสินค้า',
    stageShipping: 'กำลังจัดส่ง',
    stageDelivered: 'สำเร็จแล้ว',
    stageCancelled: 'ยกเลิกแล้ว',
    noOrdersYet: 'ยังไม่มีประวัติการสั่งซื้อในระบบ',
    noOrdersMatched: 'ไม่พบประวัติการสั่งซื้อที่ตรงกับรหัสสินค้าหรือคำค้นหานี้',
    showAllOrdersBtn: 'แสดงออเดอร์ทั้งหมด',
    storeLabel: 'ร้านค้า:',
    totalQtyLabel: 'จำนวนรวม:',
    piecesUnit: 'ชิ้น',
    carrierLabel: 'ขนส่ง:',
    viewReceiptBtn: 'ดูบิลใบเสร็จ',
    viewChatBtn: 'ดูแชตร้าน-ลูกค้า',
    colSku: 'เลขสินค้า (SKU)',
    colProductOption: 'ชื่อสินค้า & ตัวเลือก',
    colStore: 'ร้านค้า',
    colQty: 'จำนวน',
    colTotal: 'ยอดรวม',
    adminNotePlaceholder: 'หมายเหตุแอดมิน (เช่น แก้ไขย้อนหลัง / เหตุผลยกเลิก)',
    shippingStatusAriaPrefix: 'สถานะขนส่งออเดอร์',
    confirmPaidShortBtn: 'ยืนยันชำระแล้ว',
    markCompletedRetroBtn: 'แก้ไขเป็นสำเร็จย้อนหลัง',
    markCancelledRetroBtn: 'แก้ไขเป็นยกเลิกย้อนหลัง',
    markedCompletedAt: 'บันทึกสำเร็จเมื่อ:',
    markedCancelledAt: 'บันทึกยกเลิกเมื่อ:',
    adminNoteLabel: 'หมายเหตุแอดมิน:',
    chatHeaderPrefix: 'แชตระหว่างร้านค้า &',
    chatBillLabel: 'บิล',
    closeChatAria: 'ปิดหน้าต่างแชต',
    noChatYet: 'ยังไม่มีข้อความแชตระหว่างร้านค้ากับลูกค้ารายนี้',
    noChatHint: 'คุณสามารถพิมพ์ข้อความด้านล่างเพื่อตอบกลับลูกค้าในนามร้านค้าได้ทันที',
    storeAdminSenderFallback: 'ร้านค้า / แอดมิน',
    chatReplyPlaceholder: 'พิมพ์ข้อความตอบกลับลูกค้าในนามร้านค้า...',
    sendMessageBtn: 'ส่งข้อความ',

    storeSearchTitle: 'ค้นหาร้านค้าเพื่อแก้ไข',
    storeSearchSubtitle:
      'พิมพ์ชื่อร้านค้าแล้วแตะเลือกร้านเพื่อแก้ไขชื่อ โลโก้ โปรโมชั่น และสินค้าในร้าน',
    storeSearchPlaceholder: 'พิมพ์ชื่อร้านค้า เช่น Vientiane, Champa...',
    clearStoreSearchAria: 'ล้างชื่อร้าน',
    noStoreMatched: 'ไม่พบร้านค้าที่ตรงกับ',
    productsCountUnit: 'สินค้า',
    hasPromoShort: 'มีโปร',
    editStoreTitlePrefix: 'แก้ไขร้านค้า:',
    saveStoreBtn: 'บันทึกข้อมูลร้านค้า',
    storeNameLabel: 'ชื่อร้านค้า *',
    storeNamePlaceholder: 'ชื่อร้านค้า',
    storeLogoLabel: 'โลโก้ร้านค้า (อัปโหลดรูป หรือ วางลิงก์รูป)',
    uploadLogoBtn: 'อัปโหลดโลโก้',
    logoUploadedPlaceholder: 'อัปโหลดรูปโลโก้แล้ว',
    logoUrlPlaceholder: 'หรือวาง URL โลโก้ https://...',
    removeLogoTitle: 'ลบโลโก้',
    promoSettingsTitle: 'ตั้งค่าโปรโมชั่นร้านค้า (วันเริ่มต้น – วันสิ้นสุด)',
    promoWaiting: 'รอเริ่มโปรโมชั่น',
    promoExpired: 'หมดเขตแล้ว',
    promoActive: 'กำลังจัดโปรโมชั่น',
    promoTitleLabel: 'ชื่อ / รายละเอียดโปรโมชั่น',
    promoTitlePlaceholder: 'เช่น แฟลชเซลล์ลดทั้งร้าน 30% หรือ ซื้อ 1 แถม 1',
    promoStartLabel: 'วันเริ่มต้นโปรโมชั่น',
    promoEndLabel: 'วันสิ้นสุดโปรโมชั่น',
    promoDiscountLabel: 'ส่วนลดโปรโมชั่น (%)',
    promoDiscountPlaceholder: 'เช่น 30',
    promoSlideHint:
      'ตั้งส่วนลด 30% ขึ้นไป ระบบจะดึงขึ้นสไลด์หน้าหลักอัตโนมัติ (สูงสุด 10 รูป / 15 นาที หมุนเวียน 24 ชม.)',
    promoSlideActiveTag: 'ขึ้นสไลด์หน้าหลักอัตโนมัติ',
    defaultStorePromoTitle: 'โปรโมชั่นพิเศษประจำร้าน',
    logoUploadError: 'อัปโหลดโลโก้ไม่สำเร็จ',
    logoInvalidUrlError: 'ลิงก์โลโก้ร้านไม่ถูกต้อง กรุณาใช้ลิงก์ https:// หรืออัปโหลดไฟล์รูปภาพ',
    productImageUploadError: 'อัปโหลดรูปสินค้าไม่สำเร็จ',
    extraImageUploadError: 'อัปโหลดรูปเพิ่มเติมไม่สำเร็จ',
    storeSavedFeedback: (storeName) =>
      `บันทึกข้อมูลร้าน "${storeName}" และโปรโมชั่นเรียบร้อยแล้ว`,
    productAddedFeedback: (prodName, storeName) =>
      `เพิ่มสินค้า "${prodName}" เข้าสู่ร้าน ${storeName} แล้ว`,
    storeProductsTitle: (storeName, count) => `สินค้าในร้าน ${storeName} (${count})`,
    storeProductsSubtitle:
      'เพิ่มสินค้าใหม่ เพิ่มรูปสินค้า เพิ่มไซส์/ขนาด แก้ไขราคา เพิ่ม-ลดจำนวนสต็อก แล้วกดบันทึก',
    addNewProductBtn: 'เพิ่มสินค้าใหม่ในร้านนี้',
    addNewProductFormTitle: (storeName) => `เพิ่มสินค้าใหม่เข้าสู่ร้าน ${storeName}`,
    skuPlaceholder: 'เลขสินค้า (SKU) เช่น MS-NEW-01',
    productNamePlaceholder: 'ชื่อสินค้า *',
    priceKipLabel: 'ราคา (กีบ) *',
    stockQtyLabel: 'จำนวนสต็อก *',
    discountPercentLabel: 'ส่วนลด (%)',
    promoTextLabel: 'ข้อความโปรโมชั่น',
    defaultNewProdPromo: 'โปรโมชั่นพิเศษจากร้าน',
    productDescPlaceholder: 'รายละเอียดสินค้า (เช่น วัสดุ เนื้อผ้า วิธีใช้งาน)',
    productPhotosTitle: 'รูปภาพสินค้า (รูปหลักและรูปเพิ่มเติม)',
    mainPhotoAlt: 'รูปสินค้าหลัก',
    mainPhotoTag: 'รูปหลัก',
    extraPhotoAlt: 'รูปเพิ่มเติม',
    changeMainPhotoBtn: 'เปลี่ยนรูปหลัก',
    addExtraPhotosBtn: 'เพิ่มรูปสินค้า',
    removeExtraPhotoAria: 'ลบรูปเพิ่มเติม',
    sizesTitle: 'ไซส์ / ขนาดสินค้า',
    newSizeLabelPlaceholder: 'ชื่อไซส์ เช่น XL, 1000ml',
    newSizeDimPlaceholder: 'ขนาด เช่น อก 46 นิ้ว',
    newSizeDeltaPlaceholder: 'บวกราคาเพิ่ม (กีบ)',
    defaultSizeDim: 'ขนาดมาตรฐาน',
    addSizeBtn: '+ เพิ่มไซส์/ขนาด',
    cancelBtn: 'ยกเลิก',
    saveNewProductBtn: 'บันทึกเพิ่มสินค้า',
    noProductsInStore:
      'ยังไม่มีสินค้าในร้านนี้ กดปุ่ม "เพิ่มสินค้าใหม่ในร้านนี้" ด้านบนเพื่อเริ่มต้น',
    sizesUnit: 'ไซส์/ขนาด',
    photosUnit: 'รูป',
    stockPrefix: 'คลัง',
    decreaseStockAria: 'ลดจำนวนสต็อก',
    increaseStockAria: 'เพิ่มจำนวนสต็อก',
    closeEditorBtn: 'ปิดตัวแก้ไข',
    editProductBtn: 'แก้ไขสินค้า / รูป / ไซส์',
    skuLabel: 'เลขสินค้า (SKU)',
    productNameLabel: 'ชื่อสินค้า',
    promoBadgeLabel: 'ป้ายโปรโมชั่นสินค้า',
    managePhotosTitle: 'จัดการรูปสินค้า (เปลี่ยนรูปหลัก / เพิ่มรูปเพิ่มเติม)',
    addSizesTitle: 'เพิ่มไซส์ / เพิ่มขนาด',
    sizeShortPlaceholder: 'ไซส์',
    dimShortPlaceholder: 'ขนาด (ซม./นิ้ว)',
    deltaShortPlaceholder: '+ราคาเพิ่ม',
    removeSizeAria: 'ลบไซส์นี้',
    editSizeLabelPlaceholder: 'ไซส์ใหม่ เช่น XXL, 1L',
    editSizeDimPlaceholder: 'ขนาด เช่น 48 × 35 cm',
    editSizeDeltaPlaceholder: 'ราคาบวกเพิ่ม (กีบ)',
    productSavedInline: 'บันทึกการแก้ไขสินค้านี้เรียบร้อยแล้ว',
    productSaveHint: 'กดเซฟเพื่ออัปเดตข้อมูลสินค้าขึ้นหน้าร้านทันที',
    saveProductEditBtn: 'เซฟการแก้ไขสินค้า',
    readyToShipDefault: 'พร้อมจัดส่ง',
    qualityProductFromStore: (storeName) => `สินค้าคุณภาพจากร้าน ${storeName}`,

    customersTitle: (count) => `ข้อมูลลูกค้าที่ลงทะเบียนทั้งหมด (${count} บัญชี)`,
    customersSubtitle:
      'ตรวจสอบโปรไฟล์ไอดี ชื่อบัญชี เบอร์โทรศัพท์ บัญชีธนาคารที่ผูกกับโปรไฟล์ และจัดการรหัสผ่านของลูกค้า',
    customersSearchPlaceholder:
      'ค้นหาชื่อลูกค้า, โปรไฟล์ไอดี (Profile ID), เบอร์โทรศัพท์ หรือชื่อบัญชีธนาคารที่ผูกไว้',
    noCustomersYet: 'ยังไม่มีลูกค้าที่ลงทะเบียนในระบบ',
    noCustomersMatched: 'ไม่พบข้อมูลลูกค้าที่ตรงกับคำค้นหา',
    colProfileAccount: 'โปรไฟล์ & ชื่อบัญชี',
    colProfileId: 'เลขโปรไฟล์ไอดี',
    colCustomerPhone: 'เบอร์โทรศัพท์',
    colAccountPassword: 'รหัสผ่านบัญชี',
    colLinkedAccounts: 'บัญชีที่ผูกกับโปรไฟล์',
    colOrdersSpent: 'ออเดอร์ / ยอดซื้อ',
    registeredPrefix: 'สมัคร:',
    syncedFromSheet: 'ซิงก์จากชีต',
    hidePasswordTitle: 'ซ่อนรหัสผ่าน',
    showPasswordTitle: 'แสดงรหัสผ่าน',
    resetPasswordTitle: 'ตั้งรหัสผ่านใหม่ให้ลูกค้า',
    resetPasswordBtn: 'ตั้งรหัสใหม่',
    passwordUpdatedInline: 'อัปเดตรหัสผ่านใหม่แล้ว',
    newPasswordPlaceholder: 'รหัสผ่านใหม่ (4+ ตัว)',
    noLinkedBank: 'ยังไม่ได้ผูกบัญชีธนาคาร',
    ordersUnit: 'ออเดอร์',
    viewOrderHistoryBtn: 'ดูประวัติซื้อ',

    toastStoreSaved: (name) => `บันทึกข้อมูลร้านค้า "${name}" เรียบร้อยแล้ว`,
    toastProductUpdated: (name) => `อัปเดตสินค้า "${name}" เรียบร้อยแล้ว`,
    toastProductAdded: (name) => `เพิ่มสินค้าใหม่ "${name}" เรียบร้อยแล้ว`,
    toastOrderCompleted: (orderId) => `แก้ไขสถานะบิล #${orderId} เป็น "สำเร็จ" ย้อนหลังแล้ว`,
    toastOrderCancelled: (orderId) => `แก้ไขสถานะบิล #${orderId} เป็น "ยกเลิก" ย้อนหลังแล้ว`,
    toastPasswordReset: (customerId) => `อัปเดตรหัสผ่านใหม่ให้บัญชี ${customerId} เรียบร้อยแล้ว`,
    toastBankSaved: 'บันทึกข้อมูลบัญชีธนาคารแล้ว',
    toastPaymentConfirmed: (orderId) => `อนุมัติยอดเงินเข้าสำหรับ #${orderId} แล้ว`,
    toastPaymentRejected: (orderId) =>
      `ปฏิเสธ #${orderId} แล้ว — ระบบแจ้งลูกค้าว่า "ยังไม่ได้รับยอดเงิน"`,
    toastOrderStatusUpdated: (orderId, status) => `อัปเดตสถานะ #${orderId} เป็น "${status}" แล้ว`,
  },

  en: {
    controlCenterLabel: 'Admin Control Center',
    controlCenterTitle: 'Manage Orders, Stores & Customers',
    statOrders: 'Orders',
    statStores: 'Stores',
    statProducts: 'Products',
    statMembers: 'Members',
    tabOrders: 'SKU Lookup & Orders',
    tabStores: 'Stores & Products',
    tabCustomers: 'Registered Customers',
    tabPayments: 'Income, Expenses & Approvals',
    tabWorkspace: 'Google Sheets & Gmail',

    bankConnectTitle: 'Admin Receiving Bank Account (1/1 Primary)',
    bankConnectSubtitle:
      'Strictly 1 primary receiving account. Only the exact account name, account number, and QR Code bound here appear on customer checkouts.',
    singleAccountLimitBadge: 'Limit 1/1 Account',
    singleAccountLimitNotice:
      'Only 1 primary Admin receiving account can be bound. Re-entering your Admin password is required every time you bind or change it.',
    editReceivingAccountBtn: 'Bind / Edit Receiving Account & QR',
    selectBankStepTitle: 'Step 1: Choose Bank to Link',
    backBtn: 'Back',
    accountNameLabel: 'Account Holder Name (No digits) *',
    accountNamePlaceholder: 'Enter your real bank account name',
    accountNameNoDigitsError: 'Account name must contain letters only (no digits)',
    accountNumberLabel: 'Bank Account Number (Digits only, 6+ digits) *',
    accountNumberPlaceholder: 'Enter your real bank account number',
    accountNumberDigitsOnlyError: 'Account number must contain digits only',
    accountNumberMinLengthError: 'Account number must be at least 6 digits',
    qrStepTitle: 'Step 3: Upload Receiving QR Code *',
    qrStepSubtitle:
      'This QR image is displayed to customers on every payment along with account details and exact grand total.',
    uploadQrBtn: 'Upload New QR Image',
    useDefaultQrBtn: 'Use Default LAO QR',
    qrRequiredError: 'Please upload or select a receiving QR Code image first.',
    qrUploadError: 'Failed to upload QR Code image.',
    adminPasswordStepTitle: 'Step 4: Verify Admin Password to Save *',
    adminPasswordStepSubtitle:
      'For security, verify your Admin password every time before updating the receiving bank account.',
    adminPasswordPlaceholder: 'Enter Admin password',
    verifyAdminPasswordBtn: 'Verify Password',
    verifyingPasswordBtn: 'Verifying...',
    adminPasswordVerifiedOk: 'Admin password verified — ready to save.',
    confirmSaveAccountBtn: 'Confirm & Save Receiving Account + QR',
    activeQrPreviewLabel: 'Active QR Code Shown on All Customer Checkouts',
    bankSavedSuccess: 'Saved primary receiving account and QR Code.',
    pendingPaymentsTitle: 'Live QR Payment Alerts · Awaiting Your Approval',
    pendingPaymentsSubtitle:
      'The moment a customer opens the QR Code to pay, it appears here immediately. Approve to record income automatically or reject.',
    noPendingPayments: 'No pending payment approvals right now.',
    amountLabel: 'Amount',
    confirmPaymentBtn: 'Approve (Received)',
    approvePaymentBtn: 'Approve (Received)',
    rejectPaymentBtn: 'Reject (Not Received)',
    approvalAlertBannerTitle: 'Alert: Customer Payment Awaiting Your Approval',
    approvalAlertBannerSubtitle:
      'A customer opened the QR Code to pay — click "Approve" once received or "Reject" to notify them that payment has not been received yet.',
    waitingAdminApprovalBadge: 'Awaiting Your Approval',
    rejectedNotReceivedBadge: 'Rejected · Not Received',
    rejectedAtPrefix: 'Rejected at:',
    slipAttachedBadge: 'Slip Attached',
    awaitingTransferBadge: 'Customer Opening QR to Pay',
    gmailAlertSentBadge: 'Gmail Alert Sent',
    paidOrdersTitle: 'Paid Orders & Delivery Status',
    noPaidOrders: 'No paid orders yet.',
    updateOrderAriaPrefix: 'Update order status',
    openFinanceApprovalTabBtn: 'Open Income/Expenses & Approvals',
    bankNotBoundBadge: 'Not Bound Yet',
    bankNotBoundWarning:
      'Your real Admin receiving account is not bound yet. Bind your account below so customers see strictly your real account details on QR checkout.',

    financeSummaryTitle: 'Automatic Income & Expense Summary',
    financeSummarySubtitle:
      'Every approved order is logged automatically as income (broken down by items, system fee, and shipping) alongside your recorded Admin expenses.',
    totalIncomeLabel: 'Total Income (Approved)',
    totalExpenseLabel: 'Total Expenses',
    netBalanceLabel: 'Net Balance',
    approvedBillsCountLabel: 'Approved Bills',
    incomeProductSalesLabel: 'Product Sales',
    incomeSystemFeeLabel: 'System Fee',
    incomeShippingFeeLabel: 'Customer Shipping',
    addExpenseTitle: 'Record Admin Expense',
    expenseTitlePlaceholder: 'Expense title e.g. Store payout, courier shipping, packaging...',
    expenseAmountPlaceholder: 'Amount (LAK)',
    expenseNotePlaceholder: 'Optional note e.g. reference bill ID',
    expenseCategoryLabel: 'Expense Category',
    expenseCatShipping: 'Shipping / Delivery',
    expenseCatSupplier: 'Store Payout / Stock Cost',
    expenseCatPackaging: 'Packaging / Supplies',
    expenseCatMarketing: 'Ads / Promotion',
    expenseCatOther: 'Other Expense',
    addExpenseBtn: 'Save Expense',
    expenseValidationError: 'Please enter a valid expense title and positive amount.',
    expenseAddedSuccess: 'Expense recorded in the ledger.',
    ledgerTitle: 'Full Income & Expense Ledger',
    ledgerFilterAll: 'All',
    ledgerFilterIncome: 'Income Only',
    ledgerFilterExpense: 'Expenses Only',
    ledgerEmpty: 'No income or expense records yet.',
    ledgerIncomeTag: 'Income · Approved',
    ledgerExpenseTag: 'Expense',
    deleteExpenseAria: 'Delete this expense record',
    billsUnit: 'bills',

    workspaceTitle: 'Google Sheets & Gmail Integration',
    workspaceSubtitle:
      'Sync customers, addresses, products, and orders with Google Sheets plus Gmail alerts.',
    logoutShortBtn: 'Sign Out',
    workspaceConnectHint:
      'Sign in with Google to create or connect a 4-tab spreadsheet (Customers, Addresses, Products, Orders) and enable Gmail order notifications.',
    connectingGoogle: 'Connecting...',
    signInWithGoogle: 'Sign in with Google',
    connectedAs: 'Connected:',
    openSheetBtn: 'Open Sheet',
    pullProductsBtn: 'Pull Products from Sheet',
    pushProductsBtn: 'Sync Products to Sheet',
    creatingSheet: 'Creating...',
    createNewSheetBtn: 'Create New Google Sheet (4 Tabs)',
    sheetUrlPlaceholder: 'Or paste existing Sheet URL / ID',
    connectBtn: 'Connect',
    gmailNotifyLabel: 'Gmail Address for Order Alerts',
    saveBtn: 'Save',
    sheetCustomersTitle: 'Customers in Google Sheets',
    reloadBtn: 'Reload',
    noSheetCustomers: 'No synced customers yet or spreadsheet not connected.',
    colCode: 'ID',
    colCustomerName: 'Customer',
    colPhone: 'Phone',
    colStatus: 'Status',

    orderSearchTitle: 'Product SKU & Customer Order History',
    orderSearchSubtitle:
      'Search by product SKU, bill ID, store name, or customer details to inspect receipts, store chats, and retroactively mark orders completed or cancelled.',
    orderSummaryAll: 'Total',
    orderSummaryDone: 'Completed',
    orderSummaryCancelled: 'Cancelled',
    orderSearchPlaceholder:
      'Search SKU e.g. MS-CLT-001, bill ID, customer name, phone, or store name',
    clearSearchAria: 'Clear search',
    filterAll: 'All',
    filterPending: 'Unpaid',
    filterActive: 'In Progress',
    filterCompleted: 'Completed',
    filterCancelled: 'Cancelled',
    stagePending: 'Awaiting Payment',
    stagePaid: 'Paid',
    stagePacking: 'Packing',
    stageShipping: 'Shipping',
    stageDelivered: 'Completed',
    stageCancelled: 'Cancelled',
    noOrdersYet: 'No orders recorded yet.',
    noOrdersMatched: 'No orders match that SKU or search query.',
    showAllOrdersBtn: 'Show All Orders',
    storeLabel: 'Store:',
    totalQtyLabel: 'Total Qty:',
    piecesUnit: 'pcs',
    carrierLabel: 'Carrier:',
    viewReceiptBtn: 'View Receipt',
    viewChatBtn: 'Store-Customer Chat',
    colSku: 'SKU',
    colProductOption: 'Product & Variant',
    colStore: 'Store',
    colQty: 'Qty',
    colTotal: 'Subtotal',
    adminNotePlaceholder: 'Admin note (e.g. retroactive adjustment / cancellation reason)',
    shippingStatusAriaPrefix: 'Order shipping status',
    confirmPaidShortBtn: 'Mark Paid',
    markCompletedRetroBtn: 'Mark Completed (Retro)',
    markCancelledRetroBtn: 'Mark Cancelled (Retro)',
    markedCompletedAt: 'Completed at:',
    markedCancelledAt: 'Cancelled at:',
    adminNoteLabel: 'Admin note:',
    chatHeaderPrefix: 'Chat between Store &',
    chatBillLabel: 'Bill',
    closeChatAria: 'Close chat window',
    noChatYet: 'No chat messages between the store and this customer yet.',
    noChatHint: 'Type below to reply to the customer on behalf of the store.',
    storeAdminSenderFallback: 'Store / Admin',
    chatReplyPlaceholder: 'Reply to customer on behalf of store...',
    sendMessageBtn: 'Send',

    storeSearchTitle: 'Search Store to Edit',
    storeSearchSubtitle:
      'Type a store name and select it to edit its name, logo, promotion dates, and products.',
    storeSearchPlaceholder: 'Type store name e.g. Vientiane, Champa...',
    clearStoreSearchAria: 'Clear store search',
    noStoreMatched: 'No store matching',
    productsCountUnit: 'items',
    hasPromoShort: 'Promo',
    editStoreTitlePrefix: 'Edit Store:',
    saveStoreBtn: 'Save Store Changes',
    storeNameLabel: 'Store Name *',
    storeNamePlaceholder: 'Store name',
    storeLogoLabel: 'Store Logo (Upload image or paste URL)',
    uploadLogoBtn: 'Upload Logo',
    logoUploadedPlaceholder: 'Logo uploaded',
    logoUrlPlaceholder: 'Or paste logo URL https://...',
    removeLogoTitle: 'Remove logo',
    promoSettingsTitle: 'Store Promotion Schedule (Start – End Date)',
    promoWaiting: 'Upcoming',
    promoExpired: 'Ended',
    promoActive: 'Active Now',
    promoTitleLabel: 'Promotion Title / Details',
    promoTitlePlaceholder: 'e.g. Storewide 30% Off Flash Sale or Buy 1 Get 1',
    promoStartLabel: 'Start Date',
    promoEndLabel: 'End Date',
    promoDiscountLabel: 'Promotion Discount (%)',
    promoDiscountPlaceholder: 'e.g. 30',
    promoSlideHint:
      'Discounts >= 30% automatically appear on the Home slide carousel (max 10 slides per 15 min, rotating 24/7).',
    promoSlideActiveTag: 'Auto-featured on Home slide',
    defaultStorePromoTitle: 'Store Special Promotion',
    logoUploadError: 'Failed to upload store logo',
    logoInvalidUrlError: 'Invalid logo URL. Use https:// or upload an image file.',
    productImageUploadError: 'Failed to upload product image',
    extraImageUploadError: 'Failed to upload additional images',
    storeSavedFeedback: (storeName) =>
      `Saved store "${storeName}" and promotion settings.`,
    productAddedFeedback: (prodName, storeName) =>
      `Added "${prodName}" to ${storeName}.`,
    storeProductsTitle: (storeName, count) => `Products in ${storeName} (${count})`,
    storeProductsSubtitle:
      'Add products, upload photos, configure sizes/dimensions, edit prices, and adjust stock.',
    addNewProductBtn: 'Add New Product',
    addNewProductFormTitle: (storeName) => `Add New Product to ${storeName}`,
    skuPlaceholder: 'Product SKU e.g. MS-NEW-01',
    productNamePlaceholder: 'Product Name *',
    priceKipLabel: 'Price (LAK) *',
    stockQtyLabel: 'Stock Qty *',
    discountPercentLabel: 'Discount (%)',
    promoTextLabel: 'Promotion Label',
    defaultNewProdPromo: 'Store Special Deal',
    productDescPlaceholder: 'Product description (materials, features, care)',
    productPhotosTitle: 'Product Photos (Main & Additional)',
    mainPhotoAlt: 'Main product photo',
    mainPhotoTag: 'Main',
    extraPhotoAlt: 'Extra photo',
    changeMainPhotoBtn: 'Change Main Photo',
    addExtraPhotosBtn: 'Add Photos',
    removeExtraPhotoAria: 'Remove photo',
    sizesTitle: 'Sizes / Dimensions',
    newSizeLabelPlaceholder: 'Size label e.g. XL, 1000ml',
    newSizeDimPlaceholder: 'Dimensions e.g. Chest 46"',
    newSizeDeltaPlaceholder: 'Extra price (LAK)',
    defaultSizeDim: 'Standard size',
    addSizeBtn: '+ Add Size',
    cancelBtn: 'Cancel',
    saveNewProductBtn: 'Save New Product',
    noProductsInStore: 'No products in this store yet. Click "Add New Product" above.',
    sizesUnit: 'sizes',
    photosUnit: 'photos',
    stockPrefix: 'Stock',
    decreaseStockAria: 'Decrease stock',
    increaseStockAria: 'Increase stock',
    closeEditorBtn: 'Close Editor',
    editProductBtn: 'Edit Product / Photos / Sizes',
    skuLabel: 'Product SKU',
    productNameLabel: 'Product Name',
    promoBadgeLabel: 'Product Promo Tag',
    managePhotosTitle: 'Manage Product Photos (Main / Extra)',
    addSizesTitle: 'Sizes & Dimensions',
    sizeShortPlaceholder: 'Size',
    dimShortPlaceholder: 'Dimensions (cm/in)',
    deltaShortPlaceholder: '+Price',
    removeSizeAria: 'Delete size',
    editSizeLabelPlaceholder: 'New size e.g. XXL, 1L',
    editSizeDimPlaceholder: 'Dimensions e.g. 48 × 35 cm',
    editSizeDeltaPlaceholder: 'Extra price (LAK)',
    productSavedInline: 'Product updates saved.',
    productSaveHint: 'Click Save to publish updates to the storefront immediately.',
    saveProductEditBtn: 'Save Product Changes',
    readyToShipDefault: 'Ready to ship',
    qualityProductFromStore: (storeName) => `Quality item from ${storeName}`,

    customersTitle: (count) => `All Registered Customers (${count} accounts)`,
    customersSubtitle:
      'View Profile ID, account name, phone number, linked bank accounts, and manage customer passwords.',
    customersSearchPlaceholder:
      'Search customer name, Profile ID, phone number, or linked bank account',
    noCustomersYet: 'No registered customers yet.',
    noCustomersMatched: 'No customers match your search.',
    colProfileAccount: 'Profile & Name',
    colProfileId: 'Profile ID',
    colCustomerPhone: 'Phone Number',
    colAccountPassword: 'Password',
    colLinkedAccounts: 'Linked Bank Account',
    colOrdersSpent: 'Orders / Spent',
    registeredPrefix: 'Joined:',
    syncedFromSheet: 'Synced from Sheet',
    hidePasswordTitle: 'Hide password',
    showPasswordTitle: 'Show password',
    resetPasswordTitle: 'Set new password for customer',
    resetPasswordBtn: 'Reset',
    passwordUpdatedInline: 'Password updated',
    newPasswordPlaceholder: 'New password (4+ chars)',
    noLinkedBank: 'No bank account linked',
    ordersUnit: 'orders',
    viewOrderHistoryBtn: 'View Orders',

    toastStoreSaved: (name) => `Saved store "${name}" successfully`,
    toastProductUpdated: (name) => `Updated product "${name}" successfully`,
    toastProductAdded: (name) => `Added new product "${name}" successfully`,
    toastOrderCompleted: (orderId) => `Order #${orderId} marked as Completed retroactively`,
    toastOrderCancelled: (orderId) => `Order #${orderId} marked as Cancelled retroactively`,
    toastPasswordReset: (customerId) => `Updated password for ${customerId}`,
    toastBankSaved: 'Bank account details saved',
    toastPaymentConfirmed: (orderId) => `Approved payment received for #${orderId}`,
    toastPaymentRejected: (orderId) =>
      `Rejected #${orderId} — customer notified "Payment Not Received Yet"`,
    toastOrderStatusUpdated: (orderId, status) => `Updated #${orderId} to "${status}"`,
  },

  zh: {
    controlCenterLabel: '后台管理中心',
    controlCenterTitle: '选择管理订单、店铺与客户',
    statOrders: '订单',
    statStores: '店铺',
    statProducts: '商品',
    statMembers: '会员',
    tabOrders: '查商品编码 & 订单记录',
    tabStores: '管理店铺 & 商品',
    tabCustomers: '已注册客户资料',
    tabPayments: '收支明细与审批',
    tabWorkspace: 'Google Sheets & Gmail',

    bankConnectTitle: '管理员收付款主账户（限 1 个）',
    bankConnectSubtitle:
      '仅绑定 1 个主收款账户 — 客户付款界面只会显示您在此绑定的真实户名、账号与收款码。',
    singleAccountLimitBadge: '限绑定 1/1 个账户',
    singleAccountLimitNotice:
      '管理员仅支持绑定 1 个主收款账户，每次绑定或更换账户均需重新验证管理员密码。',
    editReceivingAccountBtn: '绑定 / 编辑收款账户与收款码',
    selectBankStepTitle: '步骤 1：选择要绑定的银行',
    backBtn: '返回',
    accountNameLabel: '银行户名（不可包含数字）*',
    accountNamePlaceholder: '请输入您的真实银行户名',
    accountNameNoDigitsError: '户名仅可输入文字，不可包含数字',
    accountNumberLabel: '银行账号（仅限数字，至少 6 位）*',
    accountNumberPlaceholder: '请输入您的真实银行账号',
    accountNumberDigitsOnlyError: '银行账号仅可输入数字',
    accountNumberMinLengthError: '请输入至少 6 位银行账号',
    qrStepTitle: '步骤 3：上传收款二维码 (QR Code) *',
    qrStepSubtitle: '客户每次点击付款时都会弹出此二维码及对应的应付金额。',
    uploadQrBtn: '上传新二维码图片',
    useDefaultQrBtn: '使用店铺默认 LAO QR',
    qrRequiredError: '请先上传或选择收款二维码图片',
    qrUploadError: '上传二维码图片失败',
    adminPasswordStepTitle: '步骤 4：验证管理员密码后保存 *',
    adminPasswordStepSubtitle: '为确保资金安全，每次绑定或修改收款账户都必须重新验证管理员密码。',
    adminPasswordPlaceholder: '请输入管理员密码',
    verifyAdminPasswordBtn: '验证密码',
    verifyingPasswordBtn: '验证中...',
    adminPasswordVerifiedOk: '管理员密码验证通过 — 可以保存',
    confirmSaveAccountBtn: '确认绑定主收款账户与二维码',
    activeQrPreviewLabel: '客户结算时展示的收款码',
    bankSavedSuccess: '已保存主收款账户与收款二维码',
    pendingPaymentsTitle: '实时付款扫码提醒 · 等待您的审批',
    pendingPaymentsSubtitle: '客户打开付款二维码后会立即在此弹出提醒，点击批准后将自动计入收支明细。',
    noPendingPayments: '目前没有待审批订单',
    amountLabel: '应付金额',
    confirmPaymentBtn: '批准（已收到款）',
    approvePaymentBtn: '批准（已收到款）',
    rejectPaymentBtn: '拒绝（未收到款）',
    approvalAlertBannerTitle: '提醒：有客户付款正在等待您的审批',
    approvalAlertBannerSubtitle:
      '客户已打开付款二维码 — 收到款项后点击“批准”，若尚未到账请点击“拒绝”通知客户暂未收到款。',
    waitingAdminApprovalBadge: '等待您的审批',
    rejectedNotReceivedBadge: '已拒绝 · 暂未收到款',
    rejectedAtPrefix: '拒绝时间：',
    slipAttachedBadge: '已上传转账凭证',
    awaitingTransferBadge: '客户正在扫码付款',
    gmailAlertSentBadge: '已发送 Gmail 提醒',
    paidOrdersTitle: '已付款订单 & 物流状态更新',
    noPaidOrders: '暂无已付款订单',
    updateOrderAriaPrefix: '更新订单状态',
    openFinanceApprovalTabBtn: '前往收支与审批页',
    bankNotBoundBadge: '尚未绑定账户',
    bankNotBoundWarning:
      '您尚未绑定真实收款银行账户，请先在下方绑定，客户付款页面才会显示您的真实户名与账号。',

    financeSummaryTitle: '自动收支汇总（审批后即时统计）',
    financeSummarySubtitle:
      '每笔您批准的订单都会自动统计为收入（拆分商品额、系统服务费与运费），并支持记录后台各项支出。',
    totalIncomeLabel: '总收入（已批准）',
    totalExpenseLabel: '总支出（费用）',
    netBalanceLabel: '净结余',
    approvedBillsCountLabel: '已批准账单',
    incomeProductSalesLabel: '商品销售额',
    incomeSystemFeeLabel: '系统服务费',
    incomeShippingFeeLabel: '客户运费',
    addExpenseTitle: '记录后台支出 / 费用',
    expenseTitlePlaceholder: '支出项目，如 结算商家货款、快递运费、包装耗材...',
    expenseAmountPlaceholder: '金额（基普）',
    expenseNotePlaceholder: '备注（选填），如 关联订单号',
    expenseCategoryLabel: '支出分类',
    expenseCatShipping: '物流 / 运费',
    expenseCatSupplier: '商家结算 / 货款',
    expenseCatPackaging: '包装 / 耗材',
    expenseCatMarketing: '推广 / 促销',
    expenseCatOther: '其他支出',
    addExpenseBtn: '保存支出',
    expenseValidationError: '请填写有效的支出项目与金额',
    expenseAddedSuccess: '已将支出记录到收支明细中',
    ledgerTitle: '全部收支流水明细',
    ledgerFilterAll: '全部',
    ledgerFilterIncome: '仅收入',
    ledgerFilterExpense: '仅支出',
    ledgerEmpty: '暂无收入或支出记录',
    ledgerIncomeTag: '收入 · 已批准',
    ledgerExpenseTag: '支出',
    deleteExpenseAria: '删除此支出记录',
    billsUnit: '笔',

    workspaceTitle: '连接 Google Sheets & Gmail',
    workspaceSubtitle: '同步客户、地址、商品与订单至 Google Sheets，并发送 Gmail 提醒。',
    logoutShortBtn: '退出',
    workspaceConnectHint:
      '点击 Sign in with Google 创建或连接 4 个工作表（Customers、Addresses、Products、Orders）并开启 Gmail 订单提醒。',
    connectingGoogle: '正在连接...',
    signInWithGoogle: '使用 Google 登录',
    connectedAs: '已连接：',
    openSheetBtn: '打开表格',
    pullProductsBtn: '从表格拉取商品',
    pushProductsBtn: '同步商品到表格',
    creatingSheet: '正在创建...',
    createNewSheetBtn: '新建 Google 表格（4个工作表）',
    sheetUrlPlaceholder: '或粘贴已有表格链接 / ID',
    connectBtn: '连接',
    gmailNotifyLabel: '接收订单通知的 Gmail 邮箱',
    saveBtn: '保存',
    sheetCustomersTitle: 'Google Sheets 中的客户列表',
    reloadBtn: '刷新',
    noSheetCustomers: '暂无同步的客户数据或尚未连接表格',
    colCode: '编号',
    colCustomerName: '客户姓名',
    colPhone: '手机号',
    colStatus: '状态',

    orderSearchTitle: '按商品编号查询客户订单记录',
    orderSearchSubtitle:
      '输入商品编号 (SKU)、订单号、店铺名或客户信息，可查看电子账单、数量、店铺聊天记录并补改订单为已完成或已取消。',
    orderSummaryAll: '总计',
    orderSummaryDone: '已完成',
    orderSummaryCancelled: '已取消',
    orderSearchPlaceholder: '搜索商品编号如 MS-CLT-001、订单号、客户名、手机号或店铺名',
    clearSearchAria: '清空搜索',
    filterAll: '全部',
    filterPending: '待付款',
    filterActive: '处理中',
    filterCompleted: '已完成',
    filterCancelled: '已取消',
    stagePending: '待付款',
    stagePaid: '已付款',
    stagePacking: '打包中',
    stageShipping: '配送中',
    stageDelivered: '已完成',
    stageCancelled: '已取消',
    noOrdersYet: '系统暂无订单记录',
    noOrdersMatched: '未找到匹配该商品编号或关键词的订单',
    showAllOrdersBtn: '显示全部订单',
    storeLabel: '店铺：',
    totalQtyLabel: '总数量：',
    piecesUnit: '件',
    carrierLabel: '物流：',
    viewReceiptBtn: '查看账单收据',
    viewChatBtn: '查看店铺-客户聊天',
    colSku: '商品编号 (SKU)',
    colProductOption: '商品名称与规格',
    colStore: '店铺',
    colQty: '数量',
    colTotal: '小计',
    adminNotePlaceholder: '管理员备注（如：补改原因 / 取消原因）',
    shippingStatusAriaPrefix: '订单物流状态',
    confirmPaidShortBtn: '确认已付款',
    markCompletedRetroBtn: '补改为已完成',
    markCancelledRetroBtn: '补改为已取消',
    markedCompletedAt: '标记完成时间：',
    markedCancelledAt: '标记取消时间：',
    adminNoteLabel: '管理员备注：',
    chatHeaderPrefix: '店铺与客户聊天：',
    chatBillLabel: '订单',
    closeChatAria: '关闭聊天窗口',
    noChatYet: '该客户与店铺暂无聊天记录',
    noChatHint: '您可以直接在下方输入消息代表店铺回复客户',
    storeAdminSenderFallback: '店铺 / 管理员',
    chatReplyPlaceholder: '代表店铺回复客户消息...',
    sendMessageBtn: '发送',

    storeSearchTitle: '搜索并编辑店铺',
    storeSearchSubtitle: '输入店铺名称并点击选择，可编辑店名、Logo、促销日期与店内商品。',
    storeSearchPlaceholder: '输入店铺名如 Vientiane, Champa...',
    clearStoreSearchAria: '清空店铺搜索',
    noStoreMatched: '未找到匹配的店铺：',
    productsCountUnit: '件商品',
    hasPromoShort: '有促销',
    editStoreTitlePrefix: '编辑店铺：',
    saveStoreBtn: '保存店铺信息',
    storeNameLabel: '店铺名称 *',
    storeNamePlaceholder: '店铺名称',
    storeLogoLabel: '店铺 Logo（上传图片或粘贴链接）',
    uploadLogoBtn: '上传 Logo',
    logoUploadedPlaceholder: '已上传 Logo 图片',
    logoUrlPlaceholder: '或粘贴 Logo 链接 https://...',
    removeLogoTitle: '移除 Logo',
    promoSettingsTitle: '店铺促销时间设置（开始日期 – 结束日期）',
    promoWaiting: '即将开始',
    promoExpired: '已结束',
    promoActive: '促销进行中',
    promoTitleLabel: '促销名称 / 说明',
    promoTitlePlaceholder: '例如 全店满减 30% 或 买一送一',
    promoStartLabel: '促销开始日期',
    promoEndLabel: '促销结束日期',
    promoDiscountLabel: '促销折扣 (%)',
    promoDiscountPlaceholder: '例如 30',
    promoSlideHint:
      '折扣达 30% 及以上将自动登上首页轮播图（每 15 分钟最多展示 10 张，24 小时循环轮换）',
    promoSlideActiveTag: '自动登上首页轮播',
    defaultStorePromoTitle: '店铺限时特惠',
    logoUploadError: '上传 Logo 失败',
    logoInvalidUrlError: 'Logo 链接无效，请使用 https:// 或上传图片',
    productImageUploadError: '上传商品图片失败',
    extraImageUploadError: '上传更多图片失败',
    storeSavedFeedback: (storeName) => `已保存店铺 "${storeName}" 与促销设置`,
    productAddedFeedback: (prodName, storeName) => `已将 "${prodName}" 添加至 ${storeName}`,
    storeProductsTitle: (storeName, count) => `${storeName} 的商品 (${count})`,
    storeProductsSubtitle: '新增商品、上传图片、添加尺码尺寸、修改价格与增减库存后保存。',
    addNewProductBtn: '新增本店商品',
    addNewProductFormTitle: (storeName) => `向 ${storeName} 添加新商品`,
    skuPlaceholder: '商品编号 (SKU) 如 MS-NEW-01',
    productNamePlaceholder: '商品名称 *',
    priceKipLabel: '价格 (基普) *',
    stockQtyLabel: '库存数量 *',
    discountPercentLabel: '折扣 (%)',
    promoTextLabel: '促销文案',
    defaultNewProdPromo: '店铺特惠商品',
    productDescPlaceholder: '商品详情（材质、面料、使用说明）',
    productPhotosTitle: '商品图片（主图与多图）',
    mainPhotoAlt: '商品主图',
    mainPhotoTag: '主图',
    extraPhotoAlt: '附加图',
    changeMainPhotoBtn: '更换主图',
    addExtraPhotosBtn: '添加图片',
    removeExtraPhotoAria: '删除图片',
    sizesTitle: '尺码 / 尺寸规格',
    newSizeLabelPlaceholder: '尺码名 如 XL, 1000ml',
    newSizeDimPlaceholder: '尺寸 如 胸围 46 寸',
    newSizeDeltaPlaceholder: '加价 (基普)',
    defaultSizeDim: '标准尺寸',
    addSizeBtn: '+ 添加尺码/尺寸',
    cancelBtn: '取消',
    saveNewProductBtn: '保存新增商品',
    noProductsInStore: '该店铺暂无商品，请点击上方“新增本店商品”添加。',
    sizesUnit: '个规格',
    photosUnit: '张图',
    stockPrefix: '库存',
    decreaseStockAria: '减少库存',
    increaseStockAria: '增加库存',
    closeEditorBtn: '收起编辑',
    editProductBtn: '编辑商品 / 图片 / 尺码',
    skuLabel: '商品编号 (SKU)',
    productNameLabel: '商品名称',
    promoBadgeLabel: '商品促销标签',
    managePhotosTitle: '管理商品图片（主图 / 附加图）',
    addSizesTitle: '添加尺码 / 尺寸',
    sizeShortPlaceholder: '尺码',
    dimShortPlaceholder: '尺寸 (cm/寸)',
    deltaShortPlaceholder: '+加价',
    removeSizeAria: '删除此尺码',
    editSizeLabelPlaceholder: '新尺码 如 XXL, 1L',
    editSizeDimPlaceholder: '尺寸 如 48 × 35 cm',
    editSizeDeltaPlaceholder: '加价 (基普)',
    productSavedInline: '已保存商品修改',
    productSaveHint: '点击保存后将立即同步至前台店铺',
    saveProductEditBtn: '保存商品修改',
    readyToShipDefault: '现货速发',
    qualityProductFromStore: (storeName) => `来自 ${storeName} 的精选好物`,

    customersTitle: (count) => `已注册客户列表（共 ${count} 个账号）`,
    customersSubtitle: '查看客户个人 ID、账户名、手机号、绑定的银行卡并管理登录密码。',
    customersSearchPlaceholder: '搜索客户姓名、个人 ID、手机号或绑定的银行账户',
    noCustomersYet: '暂无已注册客户',
    noCustomersMatched: '未找到匹配的客户',
    colProfileAccount: '头像与账户名',
    colProfileId: '个人资料 ID',
    colCustomerPhone: '手机号码',
    colAccountPassword: '登录密码',
    colLinkedAccounts: '绑定的银行账户',
    colOrdersSpent: '订单 / 消费额',
    registeredPrefix: '注册：',
    syncedFromSheet: '表格同步',
    hidePasswordTitle: '隐藏密码',
    showPasswordTitle: '显示密码',
    resetPasswordTitle: '为客户重置密码',
    resetPasswordBtn: '重置密码',
    passwordUpdatedInline: '已更新密码',
    newPasswordPlaceholder: '新密码（4位以上）',
    noLinkedBank: '尚未绑定银行账户',
    ordersUnit: '笔订单',
    viewOrderHistoryBtn: '查看订单',

    toastStoreSaved: (name) => `已保存店铺 "${name}" 信息`,
    toastProductUpdated: (name) => `已更新商品 "${name}"`,
    toastProductAdded: (name) => `已新增商品 "${name}"`,
    toastOrderCompleted: (orderId) => `订单 #${orderId} 已补改为“已完成”`,
    toastOrderCancelled: (orderId) => `订单 #${orderId} 已补改为“已取消”`,
    toastPasswordReset: (customerId) => `已更新账号 ${customerId} 的登录密码`,
    toastBankSaved: '已保存银行账户信息',
    toastPaymentConfirmed: (orderId) => `已批准订单 #${orderId} 收款`,
    toastPaymentRejected: (orderId) => `已拒绝 #${orderId} — 已通知客户“尚未收到款项”`,
    toastOrderStatusUpdated: (orderId, status) => `已将 #${orderId} 更新为“${status}”`,
  },
};
