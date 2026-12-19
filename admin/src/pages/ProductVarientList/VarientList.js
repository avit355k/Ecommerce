
import React, { useEffect, useState, useCallback } from "react";
import Breadcrumbs from "@mui/material/Breadcrumbs";
import { emphasize, styled } from "@mui/material/styles";
import Chip from "@mui/material/Chip";
import { Button, Dialog, Pagination } from "@mui/material";
import { FaEdit } from "react-icons/fa";
import { MdDelete } from "react-icons/md";
import API from "../../services/api";
import VarientEdit from "../../components/VarientEdit/VarientEdit";
import { showError, showSuccess, showWarning } from "../../utils/toast";

const StyledBreadcrumb = styled(Chip)(({ theme }) => ({
    backgroundColor: theme.palette.grey[100],
    height: theme.spacing(3),
    color: theme.palette.text.primary,
    fontWeight: theme.typography.fontWeightRegular,
    "&:hover, &:focus": {
        backgroundColor: emphasize(theme.palette.grey[100], 0.06),
    },
    "&:active": {
        boxShadow: theme.shadows[1],
        backgroundColor: emphasize(theme.palette.grey[100], 0.12),
    },
}));

const VarientList = () => {
    const [productsData, setProductsData] = useState([]);
    const [openEditModal, setOpenEditModal] = useState(false);
    const [editModal, setEditModal] = useState(null);

    const [page, setPage] = useState(1);

    const PER_PAGE = 10;

    // Total results and pages
    const totalResults = productsData.length;
    const totalPages = Math.max(1, Math.ceil(totalResults / PER_PAGE));

    // Get variants for the current page
    const displayedProducts = productsData.slice(
        (page - 1) * PER_PAGE,
        page * PER_PAGE
    );

    // Fetch all products with variants
    const fetchProductsData = useCallback(async () => {
        try {
            const res = await API.get("/api/varient/available");

            setProductsData(
                Array.isArray(res.data.data) ? res.data.data : []
            );

            console.log("Products with Varients", res.data.data);
        } catch (error) {
            console.error("Error in fetching products data", error);
        }
    }, []);

    useEffect(() => {
        fetchProductsData();
    }, [fetchProductsData]);

    // Keep current page valid after deleting a variant
    useEffect(() => {
        if (page > totalPages) {
            setPage(totalPages);
        }
    }, [page, totalPages]);

    // Open edit variant modal
    const handelOpenEdit = async (varientId) => {
        try {
            const res = await API.get(`/api/varient/${varientId}`);

            console.log("Edit Varient Data", res.data.data);

            setEditModal(res.data.data);
            setOpenEditModal(true);
        } catch (error) {
            console.error("Error in opening edit varient", error);
            showWarning("Failed to load product");
        }
    };

    // Delete variant handler
    const handleDeleteVarient = async (varientId) => {
        if (!window.confirm("Are you sure you want to delete this varient?")) {
            return;
        }

        try {
            await API.delete(`/api/varient/${varientId}`);

            showSuccess("Varient deleted successfully");

            await fetchProductsData();
        } catch (error) {
            console.error("Error in deleting varient", error);
            showError("Failed to delete varient");
        }
    };

    return (
        <div className="right-content w-100">
            {/* Header */}
            <div className="card border-0 w-100 d-flex flex-row align-items-center p-4">
                <h5 className="mb-0">Product Varient List</h5>

                <Breadcrumbs className="ms-auto breadcrumb_">
                    <StyledBreadcrumb label="Dashboard" />
                    <StyledBreadcrumb label="Products Varient" />
                    <StyledBreadcrumb label="Product Varient List" />
                </Breadcrumbs>
            </div>

            <div className="card p-4 mt-3">
                Product Varient List

                <div className="table-responsive mt-4">
                    <table className="table table-bordered">
                        <thead className="thead-dark">
                            <tr>
                                <th>UID</th>
                                <th style={{ width: "300px" }}>PRODUCT</th>
                                <th style={{ width: "300px" }}>ATTRIBUTES</th>
                                <th>PRICE</th>
                                <th>STOCK</th>
                                <th>VARIENT ID</th>
                                <th>SKU</th>
                                <th>ACTIVE</th>
                                <th>ACTION</th>
                            </tr>
                        </thead>

                        <tbody>
                            {displayedProducts.length > 0 ? (
                                displayedProducts.map((prodt, index) => (
                                    <tr key={prodt._id}>
                                        {/* UID */}
                                        <td>
                                            {(page - 1) * PER_PAGE + index + 1}
                                        </td>

                                        {/* PRODUCT */}
                                        <td>
                                            <div className="d-flex productBox align-items-center">
                                                <div className="imgWrapper">
                                                    <img
                                                        src={
                                                            prodt.product?.images?.[0]?.url ||
                                                            "https://via.placeholder.com/150"
                                                        }
                                                        alt={prodt.product?.name || "Product"}
                                                        className="w-100"
                                                    />
                                                </div>

                                                <div className="info ms-2">
                                                    <h6>{prodt.product?.name}</h6>
                                                    <p className="mb-0">
                                                        {prodt.product?.description}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>

                                        {/* ATTRIBUTES */}
                                        <td>
                                            {prodt.attributes
                                                ? Object.entries(prodt.attributes).map(
                                                    ([key, value]) => (
                                                        <div key={key}>
                                                            {key}: {value}
                                                        </div>
                                                    )
                                                )
                                                : "—"}
                                        </td>

                                        {/* PRICE */}
                                        <td>
                                            {prodt.discountedPrice ??
                                                prodt.price ??
                                                "—"}
                                        </td>

                                        {/* STOCK */}
                                        <td>{prodt.countInStock ?? "—"}</td>

                                        {/* VARIANT ID */}
                                        <td>{prodt._id ?? "—"}</td>

                                        {/* SKU */}
                                        <td>{prodt.sku ?? "—"}</td>

                                        {/* ACTIVE */}
                                        <td>
                                            {prodt.isActive ? "Yes" : "No"}
                                        </td>

                                        {/* ACTION */}
                                        <td>
                                            <div className="actions d-flex gap-1">
                                                <Button
                                                    size="small"
                                                    color="success"
                                                    onClick={() =>
                                                        handelOpenEdit(prodt._id)
                                                    }
                                                >
                                                    <FaEdit />
                                                </Button>

                                                <Button
                                                    size="small"
                                                    color="error"
                                                    onClick={() =>
                                                        handleDeleteVarient(prodt._id)
                                                    }
                                                >
                                                    <MdDelete />
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="9" className="text-center">
                                        No product variants found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>

                    {/* TABLE FOOTER */}
                    {totalResults > 0 && (
                        <div className="tableFooter d-flex align-items-center justify-content-between flex-wrap gap-3">
                            <p className="mb-0">
                                Showing{" "}
                                <b>
                                    {(page - 1) * PER_PAGE + 1}
                                </b>
                                {" - "}
                                <b>
                                    {Math.min(page * PER_PAGE, totalResults)}
                                </b>
                                {" of "}
                                <b>{totalResults}</b> results
                            </p>

                            <Pagination
                                count={totalPages}
                                page={page}
                                onChange={(event, value) => setPage(value)}
                                color="secondary"
                                shape="rounded"
                            />
                        </div>
                    )}
                </div>
            </div>

            {/* Edit Variant Modal */}
            <Dialog
                open={openEditModal}
                onClose={() => {
                    setOpenEditModal(false);
                    setEditModal(null);
                }}
                maxWidth="md"
                fullWidth
            >
                {editModal && (
                    <VarientEdit
                        varientData={editModal}
                        onSuccess={fetchProductsData}
                        onClose={() => {
                            setOpenEditModal(false);
                            setEditModal(null);
                        }}
                    />
                )}
            </Dialog>
        </div>
    );
};

export default VarientList;
