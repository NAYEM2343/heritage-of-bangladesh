import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import Button from '../ui/Button.jsx';
import ThumbnailImage from '../ui/ThumbnailImage.jsx';
import './AdminHeritageForm.css';

const STATUS_OPTIONS = ['Draft', 'Published', 'Archived'];
const MAX_NEW_IMAGES = 20;

function isSafeImageUrl(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 255) return false;
  for (let i = 0; i < trimmed.length; i += 1) {
    const code = trimmed.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return false;
  }
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function formatAttributesForInput(attributesJson) {
  if (attributesJson === null || attributesJson === undefined || attributesJson === '') {
    return '';
  }
  if (typeof attributesJson === 'string') {
    try {
      return JSON.stringify(JSON.parse(attributesJson), null, 2);
    } catch {
      return attributesJson;
    }
  }
  try {
    return JSON.stringify(attributesJson, null, 2);
  } catch {
    return '';
  }
}

function makeEmptyImageRow() {
  return {
    key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    image_url: '',
    caption: '',
    is_primary: false,
  };
}

export default function AdminHeritageForm({
  mode = 'create',
  initialRecord = null,
  categories = [],
  districts = [],
  isSubmitting = false,
  serverError = '',
  onSubmit,
  onCancel,
}) {
  const isEdit = mode === 'edit' && Boolean(initialRecord);

  const [title, setTitle] = useState(isEdit ? initialRecord.title || '' : '');
  const [categoryId, setCategoryId] = useState(
    isEdit && initialRecord.category_id ? String(initialRecord.category_id) : ''
  );
  const [districtId, setDistrictId] = useState(
    isEdit && initialRecord.district_id ? String(initialRecord.district_id) : ''
  );
  const [status, setStatus] = useState(
    isEdit && STATUS_OPTIONS.includes(initialRecord.status)
      ? initialRecord.status
      : 'Draft'
  );
  const [specialtyTag, setSpecialtyTag] = useState(
    isEdit ? initialRecord.specialty_tag || '' : ''
  );
  const [summary, setSummary] = useState(isEdit ? initialRecord.summary || '' : '');
  const [details, setDetails] = useState(isEdit ? initialRecord.details || '' : '');
  const [attributesInput, setAttributesInput] = useState(
    isEdit ? formatAttributesForInput(initialRecord.attributes_json) : ''
  );
  const [imageRows, setImageRows] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [imageRowErrors, setImageRowErrors] = useState({});

  const sortedDistricts = useMemo(
    () =>
      [...districts].sort((a, b) =>
        a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })
      ),
    [districts]
  );

  const existingImages = isEdit && Array.isArray(initialRecord.images)
    ? initialRecord.images
    : [];

  function handleAddImageRow() {
    if (imageRows.length >= MAX_NEW_IMAGES) return;
    setImageRows((prev) => [...prev, makeEmptyImageRow()]);
  }

  function handleUpdateImageRow(rowKey, patch) {
    setImageRows((prev) =>
      prev.map((row) => {
        if (row.key === rowKey) {
          return { ...row, ...patch };
        }
        return row;
      })
    );
    setImageRowErrors((prev) => {
      if (!prev[rowKey]) return prev;
      const next = { ...prev };
      delete next[rowKey];
      return next;
    });
  }

  function handleRemoveImageRow(rowKey) {
    setImageRows((prev) => prev.filter((row) => row.key !== rowKey));
    setImageRowErrors((prev) => {
      if (!prev[rowKey]) return prev;
      const next = { ...prev };
      delete next[rowKey];
      return next;
    });
  }

  function validateAndBuildPayload() {
    const errors = {};
    const imgErrors = {};
    const cleanTitle = title.trim();
    const cleanDetails = details.trim();
    const cleanSummary = summary.trim();
    const cleanSpecialty = specialtyTag.trim();
    const cleanAttributes = attributesInput.trim();

    if (!cleanTitle) {
      errors.title = 'Title is required.';
    } else if (cleanTitle.length > 180) {
      errors.title = 'Title must not exceed 180 characters.';
    }

    if (!categoryId) {
      errors.category_id = 'Select a heritage category.';
    }

    if (!districtId) {
      errors.district_id = 'Select a district.';
    }

    if (!STATUS_OPTIONS.includes(status)) {
      errors.status = 'Select a valid status.';
    }

    if (cleanSummary.length > 500) {
      errors.summary = 'Summary must not exceed 500 characters.';
    }

    if (cleanSpecialty.length > 120) {
      errors.specialty_tag = 'Specialty tag must not exceed 120 characters.';
    }

    if (!cleanDetails) {
      errors.details = 'Details content is required.';
    }

    let parsedAttributes = null;
    if (cleanAttributes !== '') {
      try {
        parsedAttributes = JSON.parse(cleanAttributes);
        if (parsedAttributes === null || typeof parsedAttributes !== 'object') {
          errors.attributes_json = 'Attributes JSON must be a valid JSON object or array.';
        }
      } catch (err) {
        errors.attributes_json = `Invalid JSON syntax: ${err.message}`;
      }
    }

    const cleanImages = [];
    for (const row of imageRows) {
      const url = row.image_url.trim();
      const caption = row.caption.trim();
      if (!url) {
        imgErrors[row.key] = 'Image URL is required or remove this row.';
        continue;
      }
      if (!isSafeImageUrl(url)) {
        imgErrors[row.key] = 'Use a relative path starting with / or an http/https URL (max 255 chars).';
        continue;
      }
      if (caption.length > 255) {
        imgErrors[row.key] = 'Caption must not exceed 255 characters.';
        continue;
      }
      cleanImages.push({
        image_url: url,
        caption: caption === '' ? null : caption,
        is_primary: Boolean(row.is_primary),
      });
    }

    setFieldErrors(errors);
    setImageRowErrors(imgErrors);

    if (Object.keys(errors).length > 0 || Object.keys(imgErrors).length > 0) {
      return null;
    }

    const data = {
      title: cleanTitle,
      category_id: Number(categoryId),
      district_id: Number(districtId),
      status,
      summary: cleanSummary === '' ? null : cleanSummary,
      details: cleanDetails,
      specialty_tag: cleanSpecialty === '' ? null : cleanSpecialty,
      attributes_json: parsedAttributes,
    };

    return {
      data,
      images: cleanImages.length > 0 ? cleanImages : undefined,
    };
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;
    const payload = validateAndBuildPayload();
    if (!payload) return;
    onSubmit(payload);
  }

  return (
    <form
      className="hb-ahf"
      onSubmit={handleSubmit}
      noValidate
      aria-labelledby="admin-heritage-form-title"
    >
      <div className="hb-ahf__header">
        <h2 id="admin-heritage-form-title" className="hb-h2 hb-ahf__title">
          {isEdit ? `Edit Record #${initialRecord.id}` : 'Create Heritage Record'}
        </h2>
        <Button
          type="button"
          variant="secondary"
          disabled={isSubmitting}
          onClick={onCancel}
        >
          Cancel
        </Button>
      </div>

      {serverError && (
        <div className="hb-ahf__alert" role="alert">
          {serverError}
        </div>
      )}

      <div className="hb-ahf__field">
        <div className="hb-ahf__label-row">
          <label htmlFor="ahf-title" className="hb-ahf__label">
            Title
          </label>
          <span className="hb-mono hb-ahf__counter">{title.length} / 180</span>
        </div>
        <input
          id="ahf-title"
          type="text"
          required
          maxLength={180}
          className="hb-ahf__input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={isSubmitting}
          aria-invalid={Boolean(fieldErrors.title)}
        />
        {fieldErrors.title && (
          <p className="hb-ahf__error" role="alert">
            {fieldErrors.title}
          </p>
        )}
      </div>

      <div className="hb-ahf__grid-2">
        <div className="hb-ahf__field">
          <label htmlFor="ahf-category" className="hb-ahf__label">
            Category
          </label>
          <select
            id="ahf-category"
            required
            className="hb-ahf__select"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.category_id)}
          >
            <option value="">Select category</option>
            {categories.map((cat) => (
              <option key={cat.id} value={String(cat.id)}>
                {cat.name}
              </option>
            ))}
          </select>
          {fieldErrors.category_id && (
            <p className="hb-ahf__error" role="alert">
              {fieldErrors.category_id}
            </p>
          )}
        </div>

        <div className="hb-ahf__field">
          <label htmlFor="ahf-district" className="hb-ahf__label">
            District
          </label>
          <select
            id="ahf-district"
            required
            className="hb-ahf__select"
            value={districtId}
            onChange={(e) => setDistrictId(e.target.value)}
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.district_id)}
          >
            <option value="">Select district</option>
            {sortedDistricts.map((dist) => (
              <option key={dist.id} value={String(dist.id)}>
                {dist.divisionName ? `${dist.name} (${dist.divisionName})` : dist.name}
              </option>
            ))}
          </select>
          {fieldErrors.district_id && (
            <p className="hb-ahf__error" role="alert">
              {fieldErrors.district_id}
            </p>
          )}
        </div>
      </div>

      <div className="hb-ahf__grid-2">
        <div className="hb-ahf__field">
          <label htmlFor="ahf-status" className="hb-ahf__label">
            Publication Status
          </label>
          <select
            id="ahf-status"
            className="hb-ahf__select"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.status)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
          {fieldErrors.status && (
            <p className="hb-ahf__error" role="alert">
              {fieldErrors.status}
            </p>
          )}
        </div>

        <div className="hb-ahf__field">
          <div className="hb-ahf__label-row">
            <label htmlFor="ahf-specialty" className="hb-ahf__label">
              Specialty Tag (optional)
            </label>
            <span className="hb-mono hb-ahf__counter">{specialtyTag.length} / 120</span>
          </div>
          <input
            id="ahf-specialty"
            type="text"
            maxLength={120}
            placeholder="e.g. Sultanate Architecture"
            className="hb-ahf__input"
            value={specialtyTag}
            onChange={(e) => setSpecialtyTag(e.target.value)}
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.specialty_tag)}
          />
          {fieldErrors.specialty_tag && (
            <p className="hb-ahf__error" role="alert">
              {fieldErrors.specialty_tag}
            </p>
          )}
        </div>
      </div>

      <div className="hb-ahf__field">
        <div className="hb-ahf__label-row">
          <label htmlFor="ahf-summary" className="hb-ahf__label">
            Summary (optional)
          </label>
          <span className="hb-mono hb-ahf__counter">{summary.length} / 500</span>
        </div>
        <textarea
          id="ahf-summary"
          rows={3}
          maxLength={500}
          className="hb-ahf__textarea"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          disabled={isSubmitting}
          aria-invalid={Boolean(fieldErrors.summary)}
        />
        {fieldErrors.summary && (
          <p className="hb-ahf__error" role="alert">
            {fieldErrors.summary}
          </p>
        )}
      </div>

      <div className="hb-ahf__field">
        <label htmlFor="ahf-details" className="hb-ahf__label">
          Details
        </label>
        <textarea
          id="ahf-details"
          rows={6}
          required
          className="hb-ahf__textarea"
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          disabled={isSubmitting}
          aria-invalid={Boolean(fieldErrors.details)}
        />
        {fieldErrors.details && (
          <p className="hb-ahf__error" role="alert">
            {fieldErrors.details}
          </p>
        )}
      </div>

      <div className="hb-ahf__field">
        <label htmlFor="ahf-attributes" className="hb-ahf__label">
          Structured Metadata JSON (optional)
        </label>
        <textarea
          id="ahf-attributes"
          rows={5}
          spellCheck={false}
          placeholder='{"period": "15th century", "sources": []}'
          className="hb-ahf__textarea hb-ahf__textarea--mono"
          value={attributesInput}
          onChange={(e) => setAttributesInput(e.target.value)}
          disabled={isSubmitting}
          aria-invalid={Boolean(fieldErrors.attributes_json)}
        />
        {fieldErrors.attributes_json && (
          <p className="hb-ahf__error" role="alert">
            {fieldErrors.attributes_json}
          </p>
        )}
      </div>

      {isEdit && existingImages.length > 0 && (
        <div className="hb-ahf__images-section">
          <p className="hb-ahf__label">Existing Attached Images ({existingImages.length})</p>
          <p className="hb-ahf__hint">
            Saving appends any new image rows added below without removing existing images.
          </p>
          <div className="hb-ahf__existing-images">
            {existingImages.map((img) => (
              <div key={img.id || img.image_url} className="hb-ahf__existing-tile">
                <div className="hb-ahf__existing-thumb">
                  <ThumbnailImage
                    src={img.image_url}
                    alt={img.caption || initialRecord.title}
                    className="hb-ahf__existing-img"
                    iconSize={18}
                  />
                </div>
                <div className="hb-ahf__existing-meta">
                  <span className="hb-ahf__existing-url">{img.image_url}</span>
                  {img.caption && <span className="hb-ahf__existing-caption">{img.caption}</span>}
                  {Boolean(img.is_primary) && <span className="hb-mono hb-ahf__primary-tag">Primary</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="hb-ahf__images-section">
        <div className="hb-ahf__label-row">
          <span className="hb-ahf__label">
            {isEdit ? 'Add New Images (optional, appended on save)' : 'Images (optional)'}
          </span>
          <Button
            type="button"
            variant="secondary"
            disabled={isSubmitting || imageRows.length >= MAX_NEW_IMAGES}
            onClick={handleAddImageRow}
          >
            <Plus size={15} aria-hidden="true" />
            <span>Add Image Row</span>
          </Button>
        </div>
        <p className="hb-ahf__hint">
          Use relative paths starting with / or full http/https URLs (up to 20 rows).
        </p>

        {imageRows.map((row, index) => (
          <div key={row.key} className="hb-ahf__image-row">
            <div className="hb-ahf__image-row-fields">
              <div className="hb-ahf__field">
                <label htmlFor={`ahf-img-url-${row.key}`} className="hb-ahf__label">
                  Image {index + 1} URL
                </label>
                <input
                  id={`ahf-img-url-${row.key}`}
                  type="text"
                  maxLength={255}
                  placeholder="/images/heritage/example.jpg"
                  className="hb-ahf__input"
                  value={row.image_url}
                  onChange={(e) =>
                    handleUpdateImageRow(row.key, { image_url: e.target.value })
                  }
                  disabled={isSubmitting}
                />
              </div>

              <div className="hb-ahf__field">
                <label htmlFor={`ahf-img-caption-${row.key}`} className="hb-ahf__label">
                  Caption (optional)
                </label>
                <input
                  id={`ahf-img-caption-${row.key}`}
                  type="text"
                  maxLength={255}
                  placeholder="Descriptive caption"
                  className="hb-ahf__input"
                  value={row.caption}
                  onChange={(e) =>
                    handleUpdateImageRow(row.key, { caption: e.target.value })
                  }
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="hb-ahf__image-row-actions">
              <label className="hb-ahf__checkbox-label">
                <input
                  type="checkbox"
                  checked={row.is_primary}
                  onChange={(e) =>
                    handleUpdateImageRow(row.key, { is_primary: e.target.checked })
                  }
                  disabled={isSubmitting}
                />
                <span>Primary image</span>
              </label>

              <Button
                type="button"
                variant="secondary"
                disabled={isSubmitting}
                onClick={() => handleRemoveImageRow(row.key)}
              >
                <Trash2 size={14} aria-hidden="true" />
                <span>Remove</span>
              </Button>
            </div>

            {imageRowErrors[row.key] && (
              <p className="hb-ahf__error" role="alert">
                {imageRowErrors[row.key]}
              </p>
            )}
          </div>
        ))}
      </div>

      <div className="hb-ahf__footer">
        <Button type="submit" variant="brand" disabled={isSubmitting}>
          {isSubmitting
            ? isEdit
              ? 'Saving Changes…'
              : 'Creating Record…'
            : isEdit
            ? 'Save Record Changes'
            : 'Create Heritage Record'}
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={isSubmitting}
          onClick={onCancel}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
