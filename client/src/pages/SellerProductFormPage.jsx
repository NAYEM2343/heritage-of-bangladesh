import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import ThumbnailImage from '../components/ui/ThumbnailImage.jsx';
import {
  fetchProductCategories,
  parsePositiveProductId,
} from '../services/productService.js';
import {
  createSellerProduct,
  deleteSellerProductImage,
  fetchDistrictOptions,
  fetchSellerProductById,
  fetchSellerProductsDashboard,
  publishSellerProduct,
  setSellerProductPrimaryImage,
  unpublishSellerProduct,
  updateSellerProduct,
  uploadSellerProductImages,
} from '../services/sellerService.js';
import './SellerProductFormPage.css';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGES_PER_PRODUCT = 8;

export default function SellerProductFormPage() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const validProductId = isEditMode ? parsePositiveProductId(id) : null;
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [product, setProduct] = useState(null);
  const [status, setStatus] = useState(
    isEditMode && !validProductId ? 'not_found' : 'loading'
  );
  const [loadError, setLoadError] = useState('');

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [districtId, setDistrictId] = useState('');
  const [price, setPrice] = useState('');
  const [stockQuantity, setStockQuantity] = useState('0');
  const [description, setDescription] = useState('');

  const [fieldErrors, setFieldErrors] = useState({});
  const [formAlert, setFormAlert] = useState({ type: '', message: '' });
  const [isSaving, setIsSaving] = useState(false);

  const [selectedFiles, setSelectedFiles] = useState([]);
  const fileInputRef = useRef(null);
  const [imageAlert, setImageAlert] = useState({ type: '', message: '' });
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const [imageBusyId, setImageBusyId] = useState(null);
  const [isTogglingPub, setIsTogglingPub] = useState(false);

  const populateFields = useCallback((item) => {
    setProduct(item);
    setTitle(item.title || '');
    setSlug(item.slug || '');
    setCategoryId(item.category_id ? String(item.category_id) : '');
    setDistrictId(item.district_id ? String(item.district_id) : '');
    setPrice(item.price !== undefined && item.price !== null ? String(item.price) : '');
    setStockQuantity(
      item.stock_quantity !== undefined && item.stock_quantity !== null
        ? String(item.stock_quantity)
        : '0'
    );
    setDescription(item.description || '');
  }, []);

  useEffect(() => {
    if (isEditMode && !validProductId) {
      setStatus('not_found');
      return undefined;
    }

    const controller = new AbortController();
    setStatus('loading');
    setLoadError('');

    const tasks = [
      fetchProductCategories({ signal: controller.signal }),
      fetchDistrictOptions({ signal: controller.signal }),
      isEditMode
        ? fetchSellerProductById(validProductId, { signal: controller.signal })
        : fetchSellerProductsDashboard({ signal: controller.signal }),
    ];

    Promise.all(tasks)
      .then(([catList, distList, thirdResult]) => {
        if (controller.signal.aborted) return;
        setCategories(catList);
        setDistricts(distList);

        if (isEditMode) {
          populateFields(thirdResult);
        } else if (thirdResult?.seller?.origin_district_id) {
          setDistrictId(String(thirdResult.seller.origin_district_id));
        }

        setStatus('ready');
      })
      .catch((error) => {
        if (controller.signal.aborted || error?.name === 'AbortError') return;
        setLoadError(error?.message || 'Unable to load product form.');
        if (error?.status === 404) {
          setStatus('not_found');
        } else if (error?.status === 403) {
          setStatus('denied');
        } else {
          setStatus('error');
        }
      });

    return () => controller.abort();
  }, [isEditMode, validProductId, populateFields]);

  function validateForm() {
    const errors = {};
    const cleanTitle = title.trim();
    const cleanSlug = slug.trim().toLowerCase();
    const cleanDesc = description.trim();
    const cleanPrice = price.trim();
    const cleanStock = stockQuantity.trim();

    if (cleanTitle.length < 3 || cleanTitle.length > 180) {
      errors.title = 'Product title must be between 3 and 180 characters.';
    }
    if (cleanSlug && (cleanSlug.length > 180 || !/^[a-z0-9-]+$/.test(cleanSlug))) {
      errors.slug = 'Slug may contain only lowercase letters, numbers, and hyphens.';
    }
    if (!categoryId) {
      errors.categoryId = 'Please select a product category.';
    }
    if (!districtId) {
      errors.districtId = 'Please select an origin district.';
    }
    if (!/^\d+(\.\d{1,2})?$/.test(cleanPrice) || Number(cleanPrice) <= 0) {
      errors.price = 'Price must be a positive number with up to 2 decimals.';
    }
    if (!/^\d+$/.test(cleanStock) || Number(cleanStock) > 1000000) {
      errors.stockQuantity = 'Stock must be a non-negative whole number.';
    }
    if (cleanDesc.length < 10 || cleanDesc.length > 5000) {
      errors.description =
        'Product description must be between 10 and 5000 characters.';
    }

    return {
      errors,
      payload: {
        title: cleanTitle,
        slug: cleanSlug || undefined,
        category_id: Number(categoryId),
        district_id: Number(districtId),
        price: Number(Number(cleanPrice).toFixed(2)),
        stock_quantity: Number(cleanStock),
        description: cleanDesc,
      },
    };
  }

  async function handleSave(event) {
    event.preventDefault();
    if (isSaving || categories.length === 0) return;

    const { errors, payload } = validateForm();
    setFieldErrors(errors);
    setFormAlert({ type: '', message: '' });

    if (Object.keys(errors).length > 0) return;

    setIsSaving(true);
    try {
      if (isEditMode) {
        const res = await updateSellerProduct(validProductId, payload);
        populateFields(res.data);
        setFormAlert({
          type: 'success',
          message: res?.message || 'Product details saved.',
        });
      } else {
        const res = await createSellerProduct(payload);
        navigate(`/marketplace/seller/products/${res.data.id}/edit`, {
          replace: true,
        });
      }
    } catch (error) {
      setFormAlert({
        type: 'error',
        message: error?.message || 'Unable to save product.',
      });
    } finally {
      setIsSaving(false);
    }
  }

  function handleFileChange(event) {
    const files = Array.from(event.target.files || []);
    setImageAlert({ type: '', message: '' });

    for (const file of files) {
      if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        setImageAlert({
          type: 'error',
          message: 'Only JPG, PNG, and WEBP images are allowed.',
        });
        setSelectedFiles([]);
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setImageAlert({
          type: 'error',
          message: 'Each image must be 5 MB or smaller.',
        });
        setSelectedFiles([]);
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
    }

    const currentCount = product?.images?.length || 0;
    if (currentCount + files.length > MAX_IMAGES_PER_PRODUCT) {
      setImageAlert({
        type: 'error',
        message: `At most ${MAX_IMAGES_PER_PRODUCT} images are allowed per product.`,
      });
      setSelectedFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setSelectedFiles(files);
  }

  async function handleUploadImages() {
    if (!validProductId || selectedFiles.length === 0 || isUploadingImages) return;

    setIsUploadingImages(true);
    setImageAlert({ type: '', message: '' });

    try {
      const res = await uploadSellerProductImages(validProductId, selectedFiles);
      populateFields(res.data);
      setSelectedFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setImageAlert({
        type: 'success',
        message: res?.message || 'Images uploaded.',
      });
    } catch (error) {
      setImageAlert({
        type: 'error',
        message: error?.message || 'Image upload failed.',
      });
    } finally {
      setIsUploadingImages(false);
    }
  }

  async function handleSetPrimary(imageId) {
    if (!validProductId || imageBusyId) return;
    setImageBusyId(imageId);
    setImageAlert({ type: '', message: '' });
    try {
      const res = await setSellerProductPrimaryImage(validProductId, imageId);
      populateFields(res.data);
      setImageAlert({
        type: 'success',
        message: res?.message || 'Primary image updated.',
      });
    } catch (error) {
      setImageAlert({
        type: 'error',
        message: error?.message || 'Unable to set primary image.',
      });
    } finally {
      setImageBusyId(null);
    }
  }

  async function handleDeleteImage(imageId) {
    if (!validProductId || imageBusyId) return;
    setImageBusyId(imageId);
    setImageAlert({ type: '', message: '' });
    try {
      const res = await deleteSellerProductImage(validProductId, imageId);
      populateFields(res.data);
      setImageAlert({
        type: 'success',
        message: res?.message || 'Image removed.',
      });
    } catch (error) {
      setImageAlert({
        type: 'error',
        message: error?.message || 'Unable to delete image.',
      });
    } finally {
      setImageBusyId(null);
    }
  }

  async function handleTogglePublish() {
    if (!validProductId || !product || isTogglingPub) return;
    setIsTogglingPub(true);
    setFormAlert({ type: '', message: '' });
    try {
      const res = product.is_published
        ? await unpublishSellerProduct(validProductId)
        : await publishSellerProduct(validProductId);
      populateFields(res.data);
      setFormAlert({
        type: 'success',
        message: res?.message || 'Publication state updated.',
      });
    } catch (error) {
      setFormAlert({
        type: 'error',
        message: error?.message || 'Unable to update publication state.',
      });
    } finally {
      setIsTogglingPub(false);
    }
  }

  const categoriesUnavailable = categories.length === 0;

  return (
    <section
      className="hb-seller-form-page"
      aria-labelledby="seller-product-form-heading"
    >
      <div className="hb-seller-form-page__container">
        <nav className="hb-seller-form-page__nav" aria-label="Breadcrumb">
          <Link
            className="hb-seller-form-page__back"
            to="/marketplace/seller"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to Seller Dashboard</span>
          </Link>
        </nav>

        {status === 'loading' && (
          <div className="hb-seller-form-card" role="status">
            Loading product workspace…
          </div>
        )}

        {status === 'not_found' && (
          <div className="hb-seller-form-card" role="status">
            <h1 id="seller-product-form-heading" className="hb-h2">
              Product Not Found
            </h1>
            <p className="hb-prose">
              No product belonging to your seller shop matches this ID.
            </p>
            <Button variant="secondary" to="/marketplace/seller">
              Return to Seller Dashboard
            </Button>
          </div>
        )}

        {status === 'denied' && (
          <div className="hb-seller-form-card" role="alert">
            <h1 id="seller-product-form-heading" className="hb-h2">
              Seller Access Denied
            </h1>
            <p className="hb-prose">{loadError}</p>
            <Button variant="brand" to="/marketplace/sell">
              Check Seller Verification
            </Button>
          </div>
        )}

        {status === 'error' && (
          <div className="hb-seller-form-card" role="alert">
            <h1 id="seller-product-form-heading" className="hb-h2">
              Unable to load product workspace
            </h1>
            <p className="hb-prose">{loadError}</p>
            <Button variant="secondary" to="/marketplace/seller">
              Return to Seller Dashboard
            </Button>
          </div>
        )}

        {status === 'ready' && (
          <div
            className={`hb-seller-form-page__layout${
              isEditMode ? ' hb-seller-form-page__layout--edit' : ''
            }`}
          >
            <div className="hb-seller-form-card">
              <p className="hb-eyebrow hb-seller-form-card__eyebrow">
                {isEditMode
                  ? `Product #${product?.id} · ${
                      product?.is_published ? 'PUBLISHED' : 'UNPUBLISHED DRAFT'
                    }`
                  : 'New Product Listing (Starts Unpublished)'}
              </p>
              <h1
                id="seller-product-form-heading"
                className="hb-h1 hb-seller-form-card__title"
              >
                {isEditMode ? 'Edit Product' : 'Create Product'}
              </h1>
              <p className="hb-prose hb-seller-form-card__subtitle">
                Publication is seller-controlled: new products start unpublished
                as drafts and become public only when you explicitly click
                Publish.
              </p>

              {categoriesUnavailable && (
                <div
                  className="hb-seller-form-alert hb-seller-form-alert--warning"
                  role="status"
                >
                  <strong>Product categories unavailable:</strong> The database{' '}
                  <code>product_categories</code> table currently has no
                  categories configured. Product creation and editing require a
                  valid category and cannot proceed until categories exist.
                </div>
              )}

              {formAlert.message && (
                <div
                  className={`hb-seller-form-alert hb-seller-form-alert--${formAlert.type}`}
                  role={formAlert.type === 'error' ? 'alert' : 'status'}
                >
                  {formAlert.message}
                </div>
              )}

              <form className="hb-seller-form" onSubmit={handleSave} noValidate>
                <div className="hb-seller-form__field">
                  <label htmlFor="prod-title" className="hb-seller-form__label">
                    Product title
                  </label>
                  <input
                    id="prod-title"
                    type="text"
                    required
                    maxLength={180}
                    className="hb-seller-form__input"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    disabled={isSaving || categoriesUnavailable}
                  />
                  {fieldErrors.title && (
                    <p className="hb-seller-form__error">{fieldErrors.title}</p>
                  )}
                </div>

                <div className="hb-seller-form__field">
                  <label htmlFor="prod-slug" className="hb-seller-form__label">
                    URL slug (optional)
                  </label>
                  <input
                    id="prod-slug"
                    type="text"
                    maxLength={180}
                    placeholder="auto-generated-from-title"
                    className="hb-seller-form__input"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    disabled={isSaving || categoriesUnavailable}
                  />
                  <span className="hb-seller-form__hint">
                    Lowercase letters, numbers, and hyphens only. Leave blank to
                    auto-generate uniquely from title.
                  </span>
                  {fieldErrors.slug && (
                    <p className="hb-seller-form__error">{fieldErrors.slug}</p>
                  )}
                </div>

                <div className="hb-seller-form__row">
                  <div className="hb-seller-form__field">
                    <label
                      htmlFor="prod-category"
                      className="hb-seller-form__label"
                    >
                      Product category
                    </label>
                    <select
                      id="prod-category"
                      required
                      className="hb-seller-form__select"
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      disabled={isSaving || categoriesUnavailable}
                    >
                      <option value="">
                        {categoriesUnavailable
                          ? 'No categories in database'
                          : 'Select category'}
                      </option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={String(cat.id)}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.categoryId && (
                      <p className="hb-seller-form__error">
                        {fieldErrors.categoryId}
                      </p>
                    )}
                  </div>

                  <div className="hb-seller-form__field">
                    <label
                      htmlFor="prod-district"
                      className="hb-seller-form__label"
                    >
                      Origin district
                    </label>
                    <select
                      id="prod-district"
                      required
                      className="hb-seller-form__select"
                      value={districtId}
                      onChange={(e) => setDistrictId(e.target.value)}
                      disabled={isSaving || districts.length === 0}
                    >
                      <option value="">
                        {districts.length === 0
                          ? 'No districts available'
                          : 'Select district'}
                      </option>
                      {districts.map((dist) => (
                        <option key={dist.id} value={String(dist.id)}>
                          {dist.divisionName
                            ? `${dist.name} (${dist.divisionName})`
                            : dist.name}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.districtId && (
                      <p className="hb-seller-form__error">
                        {fieldErrors.districtId}
                      </p>
                    )}
                  </div>
                </div>

                <div className="hb-seller-form__row">
                  <div className="hb-seller-form__field">
                    <label htmlFor="prod-price" className="hb-seller-form__label">
                      Price (BDT)
                    </label>
                    <input
                      id="prod-price"
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      className="hb-seller-form__input"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      disabled={isSaving || categoriesUnavailable}
                    />
                    {fieldErrors.price && (
                      <p className="hb-seller-form__error">
                        {fieldErrors.price}
                      </p>
                    )}
                  </div>

                  <div className="hb-seller-form__field">
                    <label htmlFor="prod-stock" className="hb-seller-form__label">
                      Stock quantity
                    </label>
                    <input
                      id="prod-stock"
                      type="number"
                      step="1"
                      min="0"
                      required
                      className="hb-seller-form__input"
                      value={stockQuantity}
                      onChange={(e) => setStockQuantity(e.target.value)}
                      disabled={isSaving || categoriesUnavailable}
                    />
                    {fieldErrors.stockQuantity && (
                      <p className="hb-seller-form__error">
                        {fieldErrors.stockQuantity}
                      </p>
                    )}
                  </div>
                </div>

                <div className="hb-seller-form__field">
                  <label htmlFor="prod-desc" className="hb-seller-form__label">
                    Description
                  </label>
                  <textarea
                    id="prod-desc"
                    required
                    maxLength={5000}
                    className="hb-seller-form__textarea"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    disabled={isSaving || categoriesUnavailable}
                  />
                  {fieldErrors.description && (
                    <p className="hb-seller-form__error">
                      {fieldErrors.description}
                    </p>
                  )}
                </div>

                <div className="hb-seller-form__actions">
                  <Button
                    type="submit"
                    variant="brand"
                    disabled={isSaving || categoriesUnavailable}
                  >
                    {isSaving
                      ? 'Saving…'
                      : isEditMode
                      ? 'Save Changes'
                      : 'Save Draft Product'}
                  </Button>

                  {isEditMode && product && (
                    <Button
                      type="button"
                      variant={product.is_published ? 'secondary' : 'primary'}
                      onClick={handleTogglePublish}
                      disabled={isTogglingPub || categoriesUnavailable}
                    >
                      {isTogglingPub
                        ? 'Updating…'
                        : product.is_published
                        ? 'Unpublish Product'
                        : 'Publish Product'}
                    </Button>
                  )}
                </div>
              </form>
            </div>

            {isEditMode && product && (
              <div className="hb-seller-form-card">
                <p className="hb-eyebrow hb-seller-form-card__eyebrow">
                  Product Media ({product.images?.length || 0} /{' '}
                  {MAX_IMAGES_PER_PRODUCT})
                </p>
                <h2 className="hb-h2 hb-seller-form-card__title">
                  Product Images
                </h2>
                <p className="hb-prose hb-seller-form-card__subtitle">
                  JPG, PNG, or WEBP up to 5 MB each. Images are securely hosted
                  with your listing.
                </p>

                {imageAlert.message && (
                  <div
                    className={`hb-seller-form-alert hb-seller-form-alert--${imageAlert.type}`}
                    role={imageAlert.type === 'error' ? 'alert' : 'status'}
                  >
                    {imageAlert.message}
                  </div>
                )}

                {product.images?.length > 0 ? (
                  <div className="hb-seller-images__grid">
                    {product.images.map((img) => (
                      <div key={img.id} className="hb-seller-image-tile">
                        <div className="hb-seller-image-tile__frame">
                          <ThumbnailImage
                            src={img.image_url}
                            alt={product.title}
                            className="hb-seller-image-tile__img"
                            iconSize={24}
                          />
                        </div>
                        <div className="hb-seller-image-tile__actions">
                          {img.is_primary ? (
                            <span className="hb-mono">PRIMARY IMAGE</span>
                          ) : (
                            <button
                              type="button"
                              className="hb-seller-image-tile__btn"
                              onClick={() => handleSetPrimary(img.id)}
                              disabled={imageBusyId === img.id}
                            >
                              Set Primary
                            </button>
                          )}
                          <button
                            type="button"
                            className="hb-seller-image-tile__btn hb-seller-image-tile__btn--danger"
                            onClick={() => handleDeleteImage(img.id)}
                            disabled={imageBusyId === img.id}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="hb-prose hb-seller-form-card__subtitle">
                    No product images attached yet. Storefront listings will
                    display a fallback placeholder until an image is uploaded.
                  </p>
                )}

                <div className="hb-seller-upload-box">
                  <label
                    htmlFor="prod-images-input"
                    className="hb-seller-form__label"
                  >
                    Add product images
                  </label>
                  <input
                    ref={fileInputRef}
                    id="prod-images-input"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={handleFileChange}
                    disabled={isUploadingImages}
                  />
                  <div>
                    <Button
                      type="button"
                      variant="brand"
                      onClick={handleUploadImages}
                      disabled={
                        isUploadingImages || selectedFiles.length === 0
                      }
                    >
                      {isUploadingImages
                        ? 'Uploading…'
                        : `Upload ${selectedFiles.length || ''} Selected Image(s)`.trim()}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
