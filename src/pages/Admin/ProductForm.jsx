import React, { useState } from 'react';
import { useParams, useNavigate, Navigate } from 'react-router-dom';
import { useProducts } from '../../contexts/ProductContext';
import { ArrowLeft, Save, Trash, Image as ImageIcon } from 'lucide-react';
import toast from 'react-hot-toast';

const ProductFormContent = ({ id }) => {
    const navigate = useNavigate();
    const { getProductById, addProduct, updateProduct, deleteProduct, categories } = useProducts();

    const isEditing = !!id;

    const product = isEditing ? getProductById(id) : null;

    const [formData, setFormData] = useState(() => ({
        name: product?.name || '',
        description: product?.description || '',
        price: product?.price ?? '',
        category: product?.category || 'lanches',
        image: product?.image || ''
    }));

    const [isSaving, setIsSaving] = useState(false);

    if (isEditing && !product && !isSaving) {
        return <Navigate to="/admin/cardapio" replace />;
    }

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // Só confirma e sai da tela depois que a gravação der certo
    const save = async (action, successMessage, destination) => {
        setIsSaving(true);
        try {
            await action();
            toast.success(successMessage);
            navigate(destination);
        } catch (error) {
            console.error('Falha ao gravar produto', error);
            toast.error('Não foi possível salvar. Verifique seu acesso e a conexão.');
            setIsSaving(false);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        const priceNumber = parseFloat(formData.price);
        if (isNaN(priceNumber)) {
            toast.error('Preço inválido');
            return;
        }

        const productData = {
            ...formData,
            price: priceNumber
        };

        if (isEditing) {
            save(() => updateProduct(id, productData), 'Produto atualizado com sucesso!', '/admin');
        } else {
            save(() => addProduct(productData), 'Produto criado com sucesso!', '/admin');
        }
    };

    const handleDelete = () => {
        if (window.confirm('Tem certeza que deseja excluir este produto?')) {
            save(() => deleteProduct(id), 'Produto excluído', '/admin/cardapio');
        }
    };

    return (
        <div className="container admin-page">
            <div className="admin-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <button onClick={() => navigate('/admin')} className="btn btn-outline btn-sm">
                        <ArrowLeft size={20} />
                    </button>
                    <h1>{isEditing ? 'Editar Produto' : 'Novo Produto'}</h1>
                </div>
                {isEditing && (
                    <button
                        onClick={handleDelete}
                        className="btn btn-danger btn-sm"
                        style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                    >
                        <Trash size={18} /> Excluir
                    </button>
                )}
            </div>

            <div className="admin-section" style={{ maxWidth: '800px', margin: '0 auto' }}>
                <form onSubmit={handleSubmit} className="product-form">
                    <div className="form-group">
                        <label>Nome do Produto</label>
                        <input
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            required
                            placeholder="Ex: X-Bacon"
                            className="form-control"
                            style={{
                                width: '100%',
                                padding: '0.75rem',
                                background: 'var(--bg-input)',
                                border: '1px solid var(--color-accent)',
                                color: 'var(--text-main)',
                                borderRadius: 'var(--radius-md)'
                            }}
                        />
                    </div>

                    <div className="form-group" style={{ marginTop: '1rem' }}>
                        <label>Descrição</label>
                        <textarea
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            required
                            rows="4"
                            placeholder="Ex: Pão, hambúrguer, queijo..."
                            className="form-control"
                            style={{
                                width: '100%',
                                padding: '0.75rem',
                                background: 'var(--bg-input)',
                                border: '1px solid var(--color-accent)',
                                color: 'var(--text-main)',
                                borderRadius: 'var(--radius-md)'
                            }}
                        />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
                        <div className="form-group">
                            <label>Preço (R$)</label>
                            <input
                                type="number"
                                name="price"
                                value={formData.price}
                                onChange={handleChange}
                                required
                                step="0.01"
                                min="0"
                                placeholder="0.00"
                                className="form-control"
                                style={{
                                    width: '100%',
                                    padding: '0.75rem',
                                    background: 'var(--bg-input)',
                                    border: '1px solid var(--color-accent)',
                                    color: 'var(--text-main)',
                                    borderRadius: 'var(--radius-md)'
                                }}
                            />
                        </div>

                        <div className="form-group">
                            <label>Categoria</label>
                            <select
                                name="category"
                                value={formData.category}
                                onChange={handleChange}
                                className="form-control"
                                style={{
                                    width: '100%',
                                    padding: '0.75rem',
                                    background: 'var(--bg-input)',
                                    border: '1px solid var(--color-accent)',
                                    color: 'var(--text-main)',
                                    borderRadius: 'var(--radius-md)'
                                }}
                            >
                                {categories.filter(c => c.id !== 'todos').map(cat => (
                                    <option key={cat.id} value={cat.id}>
                                        {cat.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Image URL placeholder for now - in future we can add file upload */}
                    <div className="form-group" style={{ marginTop: '1rem' }}>
                        <label>URL da Imagem (Opcional)</label>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                             <div style={{
                                 display: 'flex',
                                 alignItems: 'center',
                                 justifyContent: 'center',
                                 width: '40px',
                                 background: 'var(--bg-card)',
                                 border: '1px solid var(--color-accent)',
                                 borderRadius: 'var(--radius-md)'
                             }}>
                                 <ImageIcon size={20} />
                             </div>
                            <input
                                type="text"
                                name="image"
                                value={formData.image}
                                onChange={handleChange}
                                placeholder="https://..."
                                className="form-control"
                                style={{
                                    width: '100%',
                                    padding: '0.75rem',
                                    background: 'var(--bg-input)',
                                    border: '1px solid var(--color-accent)',
                                    color: 'var(--text-main)',
                                    borderRadius: 'var(--radius-md)'
                                }}
                            />
                        </div>
                    </div>

                    <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'flex-end' }}>
                        <button
                            type="submit"
                            disabled={isSaving}
                            className="btn btn-primary"
                            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 2rem' }}
                        >
                            <Save size={20} />
                            Salvar Produto
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

// A "key" recria o formulário ao trocar de produto
const ProductForm = () => {
    const { id } = useParams();
    return <ProductFormContent key={id || 'novo'} id={id} />;
};

export default ProductForm;
