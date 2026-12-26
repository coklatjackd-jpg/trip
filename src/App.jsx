import React, { useEffect, useRef, useState } from "react";
import html2canvas from "html2canvas";

const fields = [
  { name: "loadingDate", label: "Load Date", type: "date", className: "date-input" },
  { name: "truckNo", label: "Truck No", placeholder: "e.g. ABC 1234" },
  { name: "company", label: "Company", placeholder: "Company name" },
  { name: "location", label: "Location", placeholder: "Loading location" },
  {
    name: "salary",
    label: "Salary",
    type: "number",
    className: "money-input",
    placeholder: "0.00",
  },
  {
    name: "additionalPay",
    label: "Add Pay",
    type: "number",
    className: "money-input",
    placeholder: "0.00",
  },
];

const taskFieldsByFormat = {
  proton: [
    { name: "loadDate", label: "Load Date", type: "date" },
    { name: "loadPlace", label: "Load Place", maxLength: 500 },
    { name: "loadCapacity", label: "Load Capacity", maxLength: 200 },
    { name: "deliveryDate", label: "Delivery Date", type: "date" },
    { name: "truckNo", label: "Truck No", maxLength: 500 },
    { name: "state", label: "State", maxLength: 500 },
  ],
  tf: [
    {
      name: "loadDate",
      label: "Loading Date",
      type: "date",
      dateFormat: "DD/MM/YYYY",
    },
    { name: "vendor", label: "Vendor", maxLength: 500 },
    { name: "company", label: "Company", maxLength: 500 },
    { name: "truckNo", label: "Truck No", maxLength: 500 },
    { name: "state", label: "State", maxLength: 500 },
    { name: "totalDO", label: "TD", maxLength: 200 },
  ],
};

const tfRoutePrefix = "TF Value Mart";
const malaysiaStateOptions = [
  "Johor",
  "Kedah",
  "Kelantan",
  "Melaka",
  "Negeri Sembilan",
  "Pahang",
  "Pulau Pinang",
  "Perak",
  "Perlis",
  "Sabah",
  "Sarawak",
  "Selangor",
  "Terengganu",
  "Kuala Lumpur",
  "Labuan",
  "Putrajaya",
];

function createEmptyRow(id) {
  return {
    id,
    isSubRow: false,
    parentId: null,
    loadingDate: "",
    truckNo: "",
    company: "",
    location: "",
    salary: "",
    additionalPay: "",
    task: createEmptyTask(),
    remark: "",
  };
}

function createEmptyTask() {
  return {
    format: "proton",
    loadDate: "",
    loadPlace: "",
    loadCapacity: "",
    deliveryDate: "",
    vendor: "SL TRANSPORT",
    company: "SL TRANSPORT",
    truckNo: "",
    state: "",
    routes: "",
    routeItems: [""],
    totalDO: "",
  };
}

function parseTask(value) {
  if (!value) {
    return createEmptyTask();
  }

  let parsedTask;
  try {
    parsedTask = JSON.parse(value);
  } catch {
    return { ...createEmptyTask(), routeItems: [value] };
  }

  if (!parsedTask || typeof parsedTask !== "object" || Array.isArray(parsedTask)) {
    return { ...createEmptyTask(), routeItems: [value] };
  }

  const routeItems = Array.isArray(parsedTask.routeItems)
    ? parsedTask.routeItems.filter((item) => typeof item === "string")
    : [];

  return {
    format: parsedTask.format === "tf" ? "tf" : "proton",
    loadDate: typeof parsedTask.loadDate === "string" ? parsedTask.loadDate : "",
    loadPlace: typeof parsedTask.loadPlace === "string" ? parsedTask.loadPlace : "",
    loadCapacity:
      typeof parsedTask.loadCapacity === "string" ? parsedTask.loadCapacity : "",
    deliveryDate:
      typeof parsedTask.deliveryDate === "string" ? parsedTask.deliveryDate : "",
    vendor:
      typeof parsedTask.vendor === "string"
        ? parsedTask.vendor
        : parsedTask.format === "tf"
          ? "SL TRANSPORT"
          : "",
    company:
      typeof parsedTask.company === "string"
        ? parsedTask.company
        : parsedTask.format === "tf"
          ? "SL TRANSPORT"
          : "",
    truckNo: typeof parsedTask.truckNo === "string" ? parsedTask.truckNo : "",
    state: typeof parsedTask.state === "string" ? parsedTask.state : "",
    routes: typeof parsedTask.routes === "string" ? parsedTask.routes : "",
    routeItems: routeItems.length ? routeItems : [""],
    totalDO: typeof parsedTask.totalDO === "string" ? parsedTask.totalDO : "",
  };
}

function formatLoadDate(value) {
  if (!value) {
    return "";
  }

  const [, , day] = value.split("-").map(Number);
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return `${dayNames[date.getUTCDay()]}, ${day}`;
}

function formatTaskDate(value) {
  if (!value) {
    return "";
  }

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const displayMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  const [year, month, day] = isoMatch
    ? isoMatch.slice(1)
    : displayMatch
      ? [displayMatch[3], displayMatch[2], displayMatch[1]]
      : [];

  if (!year || !month || !day) {
    return value;
  }

  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (
    date.getUTCFullYear() !== Number(year) ||
    date.getUTCMonth() !== Number(month) - 1 ||
    date.getUTCDate() !== Number(day)
  ) {
    return value;
  }

  return `${day}/${month}/${year}`;
}

function formatTaskFieldValue(field, value) {
  return field.dateFormat === "DD/MM/YYYY" ? formatTaskDate(value) : value;
}

function formatTaskRoute(route, format) {
  const value = route.trim();
  if (!value || format !== "tf") {
    return value;
  }

  const normalizedValue = value.toLowerCase();
  const normalizedPrefix = tfRoutePrefix.toLowerCase();
  return normalizedValue === normalizedPrefix ||
    normalizedValue.startsWith(`${normalizedPrefix} `)
    ? value
    : `${tfRoutePrefix} ${value}`;
}

function formatTaskInputValue(field, value) {
  if (field.type !== "date" || field.dateFormat !== "DD/MM/YYYY") {
    return formatTaskFieldValue(field, value);
  }

  const displayMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(formatTaskDate(value));
  return displayMatch
    ? `${displayMatch[3]}-${displayMatch[2]}-${displayMatch[1]}`
    : "";
}

function formatAmount(value) {
  if (value === "" || value === null || value === undefined) {
    return "";
  }

  const amount = Number(value);
  if (!Number.isFinite(amount)) {
    return "";
  }

  return Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
}

function sumAmounts(rows, fieldName) {
  return rows.reduce((total, row) => {
    const amount = Number(row[fieldName]);
    return Number.isFinite(amount) ? total + amount : total;
  }, 0);
}

function getCurrentMonth() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function formatPrintMonth(value) {
  if (!value) {
    return "";
  }

  const [year, month] = value.split("-").map(Number);
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  return `${monthNames[month - 1]} ${year}`;
}

function App() {
  const initialMonth = getCurrentMonth();
  const [rows, setRows] = useState([]);
  const [editingRows, setEditingRows] = useState(() => new Set());
  const [name, setName] = useState("");
  const [month, setMonth] = useState(initialMonth);
  const [advance, setAdvance] = useState("");
  const [isEditMode, setIsEditMode] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isTripLoading, setIsTripLoading] = useState(true);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarClosing, setIsSidebarClosing] = useState(false);
  const [isTripSubmenuOpen, setIsTripSubmenuOpen] = useState(false);
  const [activeTripMenu, setActiveTripMenu] = useState("");
  const [tripFilterQuery, setTripFilterQuery] = useState("");
  const tripMenuNames = ["TF Value Mart", "Preffered & Furi", "Shopee"];
  const [tripRowsByName, setTripRowsByName] = useState({
    "TF Value Mart": [],
    "Preffered & Furi": [],
    Shopee: [],
  });
  const [tripEditByName, setTripEditByName] = useState({
    "TF Value Mart": false,
    "Preffered & Furi": false,
    Shopee: false,
  });
  const [tripDirtyByName, setTripDirtyByName] = useState({
    "TF Value Mart": false,
    "Preffered & Furi": false,
    Shopee: false,
  });
  const tripSavedRows = useRef({
    "TF Value Mart": [],
    "Preffered & Furi": [],
    Shopee: [],
  });
  const tfNextRowId = useRef(1);
  const [taskModalRowId, setTaskModalRowId] = useState(null);
  const [taskDraft, setTaskDraft] = useState(createEmptyTask);
  const [isCapturingTaskScreenshot, setIsCapturingTaskScreenshot] =
    useState(false);
  const [taskScreenshotError, setTaskScreenshotError] = useState("");
  const [taskCopyStatus, setTaskCopyStatus] = useState("");
  const [taskCopyError, setTaskCopyError] = useState(false);
  const nextRowId = useRef(1);
  const changeVersion = useRef(0);
  const monthLoadRequest = useRef(0);
  const taskModalRef = useRef(null);
  const sidebarCloseTimer = useRef(null);
  const savedSchedule = useRef({
    name: "",
    month: initialMonth,
    advance: "",
    rows: [],
  });
  const totalSalary = sumAmounts(rows, "salary");
  const totalAdditionalPay = sumAmounts(rows, "additionalPay");
  const subtotal = totalSalary + totalAdditionalPay;
  const taskModalIsEditable = editingRows.has(taskModalRowId);
  const tfRows =
    activeTripMenu && tripRowsByName[activeTripMenu]
      ? tripRowsByName[activeTripMenu]
      : [];
  const isTfEditMode = Boolean(tripEditByName[activeTripMenu]);
  const isTfDirty = Boolean(tripDirtyByName[activeTripMenu]);
  const normalizedTripFilter = tripFilterQuery.trim().toLowerCase();
  const filteredTfRows = normalizedTripFilter
    ? tfRows.filter((row) => {
        const searchableText = [
          formatAmount(row.salary),
          row.state,
          ...row.locations,
        ]
          .join(" ")
          .toLowerCase();
        return searchableText.includes(normalizedTripFilter);
      })
    : tfRows;

  function createScheduleRows(scheduleRows) {
    let parentId = null;
    return scheduleRows.map((row) => {
      const createdRow = {
        ...createEmptyRow(nextRowId.current++),
        ...row,
        parentId: row.isSubRow ? parentId : null,
        salary: formatAmount(row.salary),
        additionalPay: formatAmount(row.additionalPay),
        task: parseTask(row.task),
      };
      if (!createdRow.isSubRow) {
        parentId = createdRow.id;
      }
      return createdRow;
    });
  }

  function hasUnsavedMonthData() {
    const saved = savedSchedule.current;
    const rowFields = [
      "loadingDate",
      "truckNo",
      "company",
      "location",
      "salary",
      "additionalPay",
      "task",
      "remark",
    ];

    return (
      isDirty &&
      (name !== saved.name ||
        month !== saved.month ||
        advance !== saved.advance ||
        rows.length !== saved.rows.length ||
        rows.some((row, index) => {
          const savedRow = saved.rows[index];
          return (
            !savedRow ||
            rowFields.some((field) => row[field] !== savedRow[field])
          );
        }))
    );
  }

  function openSidebar() {
    if (sidebarCloseTimer.current) {
      window.clearTimeout(sidebarCloseTimer.current);
      sidebarCloseTimer.current = null;
    }
    setIsSidebarClosing(false);
    setIsSidebarOpen(true);
  }

  function closeSidebar() {
    if (!isSidebarOpen || isSidebarClosing) {
      return;
    }

    setIsSidebarClosing(true);
    sidebarCloseTimer.current = window.setTimeout(() => {
      setIsSidebarOpen(false);
      setIsSidebarClosing(false);
      sidebarCloseTimer.current = null;
    }, 240);
  }

  function switchTripMenu(tripName) {
    if (tripName === activeTripMenu) {
      closeSidebar();
      return;
    }

    const hasActiveUnsavedChanges =
      tripMenuNames.includes(activeTripMenu)
        ? isTfDirty
        : isDirty;

    if (
      hasActiveUnsavedChanges &&
      !window.confirm(
        `Discard unsaved changes and switch to ${tripName}?`,
      )
    ) {
      return;
    }

    if (tripMenuNames.includes(activeTripMenu) && isTfDirty) {
      setTripRowsByName((current) => ({
        ...current,
        [activeTripMenu]: tripSavedRows.current[activeTripMenu].map((row) => ({
          ...row,
          locations: [...row.locations],
        })),
      }));
      setTripDirtyByName((current) => ({
        ...current,
        [activeTripMenu]: false,
      }));
      setTripEditByName((current) => ({
        ...current,
        [activeTripMenu]: false,
      }));
    } else if (!tripMenuNames.includes(activeTripMenu) && isDirty) {
      const saved = savedSchedule.current;
      setName(saved.name);
      setMonth(saved.month);
      setAdvance(saved.advance);
      setRows(saved.rows.map((row) => ({ ...row })));
      setEditingRows(new Set());
      setIsEditMode(false);
      setIsDirty(false);
      setSaveMessage("");
      setSaveError(false);
    }

    setActiveTripMenu(tripName);
    setTripFilterQuery("");
    closeSidebar();
  }

  function markTripDirty() {
    setTripDirtyByName((current) => ({
      ...current,
      [activeTripMenu]: true,
    }));
  }

  function updateTripRows(updater) {
    setTripRowsByName((current) => ({
      ...current,
      [activeTripMenu]: updater(current[activeTripMenu] ?? []),
    }));
  }

  function addTfRow() {
    updateTripRows((currentRows) => [
      ...currentRows,
      {
        id: tfNextRowId.current++,
        salary: "",
        state: malaysiaStateOptions[0],
        locations: [""],
      },
    ]);
    markTripDirty();
  }

  function updateTfRow(id, field, value) {
    updateTripRows((currentRows) =>
      currentRows.map((row) =>
        row.id === id ? { ...row, [field]: value } : row,
      ),
    );
    markTripDirty();
  }

  function updateTfLocation(rowId, index, value) {
    updateTripRows((currentRows) =>
      currentRows.map((row) =>
        row.id === rowId
          ? {
              ...row,
              locations: row.locations.map((location, locationIndex) =>
                locationIndex === index ? value : location,
              ),
            }
          : row,
      ),
    );
    markTripDirty();
  }

  function addTfLocation(rowId) {
    updateTripRows((currentRows) =>
      currentRows.map((row) =>
        row.id === rowId
          ? { ...row, locations: [...row.locations, ""] }
          : row,
      ),
    );
    markTripDirty();
  }

  function removeTfLocation(rowId, index) {
    updateTripRows((currentRows) =>
      currentRows.map((row) =>
        row.id === rowId
          ? {
              ...row,
              locations: row.locations.filter(
                (_location, locationIndex) => locationIndex !== index,
              ),
            }
          : row,
      ),
    );
    markTripDirty();
  }

  function deleteTfRow(id) {
    if (!window.confirm(`Remove this ${activeTripMenu} row?`)) {
      return;
    }
    updateTripRows((currentRows) => currentRows.filter((row) => row.id !== id));
    markTripDirty();
  }

  function moveTfRow(id, direction) {
    updateTripRows((currentRows) => {
      const index = currentRows.findIndex((row) => row.id === id);
      const targetIndex = index + direction;
      if (
        index === -1 ||
        targetIndex < 0 ||
        targetIndex >= currentRows.length
      ) {
        return currentRows;
      }

      const reorderedRows = [...currentRows];
      [reorderedRows[index], reorderedRows[targetIndex]] = [
        reorderedRows[targetIndex],
        reorderedRows[index],
      ];
      return reorderedRows;
    });
    markTripDirty();
  }

  function isAddedTfRow(row) {
    return !tripSavedRows.current[activeTripMenu].some(
      (savedRow) => savedRow.id === row.id,
    );
  }

  function isTfFieldChanged(row, field) {
    if (isAddedTfRow(row)) {
      return false;
    }

    const savedRow = tripSavedRows.current[activeTripMenu].find(
      (entry) => entry.id === row.id,
    );
    if (!savedRow) {
      return false;
    }

    if (field === "locations") {
      return JSON.stringify(row.locations) !== JSON.stringify(savedRow.locations);
    }

    return row[field] !== savedRow[field];
  }

  async function saveTfChanges() {
    const tripName = activeTripMenu;
    const saveSnapshot = tfRows.map((row) => ({
      ...row,
      locations: [...row.locations],
    }));
    setIsSaving(true);
    setSaveMessage("");
    setSaveError(false);

    try {
      const response = await fetch("/api/trips", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: tripName,
          rows: saveSnapshot.map(({ id: _id, ...row }) => row),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error ?? "Could not save the trip list.");
      }

      tripSavedRows.current[tripName] = saveSnapshot;
      setTripDirtyByName((current) => ({
        ...current,
        [tripName]: false,
      }));
      setTripEditByName((current) => ({
        ...current,
        [tripName]: false,
      }));
      setSaveMessage("Trip list saved to the database.");
      setSaveError(false);
    } catch (error) {
      setSaveMessage(`Could not save the trip list: ${error.message}`);
      setSaveError(true);
    } finally {
      setIsSaving(false);
    }
  }

  function cancelTfChanges() {
    if (!window.confirm(`Discard all unsaved ${activeTripMenu} changes?`)) {
      return;
    }

    setTripRowsByName((current) => ({
      ...current,
      [activeTripMenu]: tripSavedRows.current[activeTripMenu].map((row) => ({
        ...row,
        locations: [...row.locations],
      })),
    }));
    setTripDirtyByName((current) => ({
      ...current,
      [activeTripMenu]: false,
    }));
    setTripEditByName((current) => ({
      ...current,
      [activeTripMenu]: false,
    }));
  }

  useEffect(
    () => () => {
      if (sidebarCloseTimer.current) {
        window.clearTimeout(sidebarCloseTimer.current);
      }
    },
    [],
  );

  useEffect(() => {
    if (!isSidebarOpen) {
      return undefined;
    }

    function closeSidebarOnEscape(event) {
      if (event.key === "Escape") {
        closeSidebar();
      }
    }

    window.addEventListener("keydown", closeSidebarOnEscape);
    return () => window.removeEventListener("keydown", closeSidebarOnEscape);
  }, [isSidebarOpen]);

  useEffect(() => {
    if (taskModalRowId === null) {
      return undefined;
    }

    function closeTaskModalOnEscape(event) {
      if (event.key === "Escape") {
        setTaskModalRowId(null);
      }
    }

    window.addEventListener("keydown", closeTaskModalOnEscape);
    return () => window.removeEventListener("keydown", closeTaskModalOnEscape);
  }, [taskModalRowId]);

  useEffect(() => {
    let active = true;

    async function loadLatestSchedule() {
      try {
        const response = await fetch("/api/schedules/latest");
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.error ?? "Could not load the saved schedule.");
        }

        if (active && result) {
          const loadedRows = createScheduleRows(result.rows);
          savedSchedule.current = {
            name: result.name,
            month: result.month,
            advance: formatAmount(result.advance),
            rows: loadedRows,
          };
          setName(result.name);
          setMonth(result.month);
          setAdvance(savedSchedule.current.advance);
          setRows(loadedRows);
        }
      } catch (error) {
        if (active) {
          setSaveMessage(
            `Could not load the saved schedule: ${error.message}`,
          );
          setSaveError(true);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadLatestSchedule();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadTripEntries() {
      try {
        const response = await fetch("/api/trips");
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.error ?? "Could not load saved trip lists.");
        }

        if (!active) {
          return;
        }

        const tripMenuNames = ["TF Value Mart", "Preffered & Furi", "Shopee"];
        const loadedRowsByName = {};
        for (const tripName of tripMenuNames) {
          loadedRowsByName[tripName] = (result[tripName] ?? []).map((row) => ({
            id: tfNextRowId.current++,
            salary: formatAmount(row.salary),
            state:
              typeof row.state === "string" && row.state
                ? row.state
                : malaysiaStateOptions[0],
            locations:
              Array.isArray(row.locations) && row.locations.length
                ? [...row.locations]
                : [""],
          }));
        }

        tripSavedRows.current = loadedRowsByName;
        setTripRowsByName(loadedRowsByName);
      } catch (error) {
        if (active) {
          setSaveMessage(`Could not load saved trip lists: ${error.message}`);
          setSaveError(true);
        }
      } finally {
        if (active) {
          setIsTripLoading(false);
        }
      }
    }

    void loadTripEntries();
    return () => {
      active = false;
    };
  }, []);

  function markChanged() {
    changeVersion.current += 1;
    setIsDirty(true);
    setSaveMessage("");
    setSaveError(false);
  }

  async function loadMonthSchedule(nextMonth) {
    if (!nextMonth || nextMonth === month) {
      return;
    }

    if (
      hasUnsavedMonthData() &&
      !window.confirm("Discard unsaved changes for this month?")
    ) {
      return;
    }

    const scheduleName = name.trim();
    if (!scheduleName) {
      const emptySchedule = {
        name,
        month: nextMonth,
        advance: "",
        rows: [],
      };
      savedSchedule.current = emptySchedule;
      setMonth(nextMonth);
      setAdvance("");
      setRows([]);
      setEditingRows(new Set());
      setIsEditMode(false);
      setIsDirty(false);
      setSaveMessage("No schedule saved for this month yet.");
      setSaveError(false);
      return;
    }

    const requestId = ++monthLoadRequest.current;
    setIsLoading(true);
    setSaveMessage(`Loading ${formatPrintMonth(nextMonth)}...`);
    setSaveError(false);

    try {
      const query = new URLSearchParams({
        name: scheduleName,
        month: nextMonth,
      });
      const response = await fetch(`/api/schedules?${query}`);
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error ?? "Could not load the selected month.");
      }

      if (requestId !== monthLoadRequest.current) {
        return;
      }

      const loadedSchedule = {
        name: result?.name ?? name,
        month: nextMonth,
        advance: formatAmount(result?.advance),
        rows: createScheduleRows(result?.rows ?? []),
      };
      savedSchedule.current = loadedSchedule;
      setName(loadedSchedule.name);
      setMonth(loadedSchedule.month);
      setAdvance(loadedSchedule.advance);
      setRows(loadedSchedule.rows);
      setEditingRows(new Set());
      setIsEditMode(false);
      setIsDirty(!result);
      setSaveMessage(
        result
          ? "Loaded saved schedule."
          : "No schedule saved for this month yet.",
      );
    } catch (error) {
      if (requestId === monthLoadRequest.current) {
        setSaveMessage(`Could not load the selected month: ${error.message}`);
        setSaveError(true);
      }
    } finally {
      if (requestId === monthLoadRequest.current) {
        setIsLoading(false);
      }
    }
  }

  function addRow() {
    const newRow = createEmptyRow(nextRowId.current++);
    setRows((currentRows) => [...currentRows, newRow]);
    setEditingRows((currentRows) => new Set(currentRows).add(newRow.id));
    markChanged();
  }

  function addSubRow(parentId) {
    const newRow = {
      ...createEmptyRow(nextRowId.current++),
      isSubRow: true,
      parentId,
    };
    setRows((currentRows) => {
      const parentIndex = currentRows.findIndex((row) => row.id === parentId);
      if (parentIndex === -1) {
        return currentRows;
      }

      newRow.loadingDate = currentRows[parentIndex].loadingDate;
      let insertIndex = parentIndex + 1;
      while (
        insertIndex < currentRows.length &&
        currentRows[insertIndex].parentId === parentId
      ) {
        insertIndex += 1;
      }
      return [
        ...currentRows.slice(0, insertIndex),
        newRow,
        ...currentRows.slice(insertIndex),
      ];
    });
    setEditingRows((currentRows) => new Set(currentRows).add(newRow.id));
    markChanged();
  }

  function toggleEditMode() {
    if (
      isEditMode &&
      isDirty &&
      !window.confirm(
        "Exit edit mode without saving? Your unsaved changes will remain available until you save or discard them.",
      )
    ) {
      return;
    }

    const nextMode = !isEditMode;
    setIsEditMode(nextMode);
    setEditingRows(
      nextMode
        ? new Set(rows.map((row) => row.id))
        : new Set(),
    );
  }

  function updateRow(id, field, value) {
    setRows((currentRows) => {
      const updatedRows = currentRows.map((row) =>
        row.id === id ? { ...row, [field]: value } : row,
      );
      if (field === "loadingDate") {
        const updatedRow = updatedRows.find((row) => row.id === id);
        if (updatedRow && !updatedRow.isSubRow) {
          return updatedRows.map((row) =>
            row.parentId === id ? { ...row, loadingDate: value } : row,
          );
        }
      }
      return updatedRows;
    });
    markChanged();
  }

  function isAddedRow(row) {
    return (
      isDirty &&
      !savedSchedule.current.rows.some((savedRow) => savedRow.id === row.id)
    );
  }

  function isFieldUnsaved(row, field) {
    if (!isDirty || isAddedRow(row)) {
      return false;
    }

    const savedRow = savedSchedule.current.rows.find(
      (entry) => entry.id === row.id,
    );
    if (!savedRow) {
      return false;
    }

    if (typeof row[field] === "object" || typeof savedRow[field] === "object") {
      return JSON.stringify(row[field]) !== JSON.stringify(savedRow[field]);
    }

    return row[field] !== savedRow[field];
  }

  function openTaskModal(row) {
    setTaskDraft({ ...row.task, routeItems: [...row.task.routeItems] });
    setTaskScreenshotError("");
    setTaskCopyStatus("");
    setTaskCopyError(false);
    setTaskModalRowId(row.id);
  }

  async function copyTaskText() {
    const lines = taskFieldsByFormat[taskDraft.format].map(
      (field) =>
        `${field.label}: ${formatTaskFieldValue(field, taskDraft[field.name]) || "—"}`,
    );
    lines.push(`Routes: ${taskDraft.routes || "—"}`);
    const routes = taskDraft.routeItems.filter((route) => route.trim());
    if (routes.length) {
      lines.push(
        "",
        ...routes.map(
          (route, index) =>
            `${index + 1}. ${formatTaskRoute(route, taskDraft.format)}`,
        ),
      );
    }
    if (taskDraft.format === "proton") {
      lines.push(`Total DO: ${taskDraft.totalDO || "—"}`);
    }

    setTaskCopyStatus("");
    setTaskCopyError(false);
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setTaskCopyStatus("Task text copied to clipboard.");
    } catch (error) {
      console.error("Task text copy failed:", error);
      setTaskCopyStatus("Unable to copy task text. Please try again.");
      setTaskCopyError(true);
    }
  }

  async function downloadTaskScreenshot() {
    if (!taskModalRef.current) {
      return;
    }

    let downloadUrl;
    let downloadLink;
    setIsCapturingTaskScreenshot(true);
    setTaskScreenshotError("");
    try {
      const canvas = await html2canvas(taskModalRef.current, {
        backgroundColor: "#fff",
        scale: Math.min(window.devicePixelRatio || 1, 2),
      });
      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob((result) => {
          if (result) {
            resolve(result);
          } else {
            reject(new Error("The browser could not encode the screenshot."));
          }
        }, "image/png");
      });
      downloadUrl = URL.createObjectURL(blob);
      downloadLink = document.createElement("a");
      const date = new Date().toISOString().slice(0, 10);
      downloadLink.download = `task-${taskDraft.format}-${date}.png`;
      downloadLink.href = downloadUrl;
      downloadLink.style.display = "none";
      document.body.append(downloadLink);
      downloadLink.click();
    } catch (error) {
      console.error("Task screenshot failed:", error);
      setTaskScreenshotError("Unable to create screenshot. Please try again.");
    } finally {
      downloadLink?.remove();
      if (downloadUrl) {
        window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
      }
      setIsCapturingTaskScreenshot(false);
    }
  }

  function updateTaskDraft(field, value) {
    setTaskDraft((currentTask) => ({ ...currentTask, [field]: value }));
  }

  function updateTaskRoute(index, value) {
    setTaskDraft((currentTask) => ({
      ...currentTask,
      routeItems: currentTask.routeItems.map((route, routeIndex) =>
        routeIndex === index ? value : route,
      ),
    }));
  }

  function addTaskRoute() {
    setTaskDraft((currentTask) => ({
      ...currentTask,
      routeItems: [...currentTask.routeItems, ""],
    }));
  }

  function removeTaskRoute(index) {
    setTaskDraft((currentTask) => ({
      ...currentTask,
      routeItems: currentTask.routeItems.filter(
        (_route, routeIndex) => routeIndex !== index,
      ),
    }));
  }

  function isTaskFieldUnsaved(field) {
    if (!taskModalRowId) {
      return false;
    }

    const row = rows.find((entry) => entry.id === taskModalRowId);
    if (!row) {
      return false;
    }
    if (isAddedRow(row)) {
      return true;
    }

    const savedValue = row.task?.[field];
    const draftValue = taskDraft[field];
    if (typeof draftValue === "object" || typeof savedValue === "object") {
      return JSON.stringify(draftValue) !== JSON.stringify(savedValue);
    }
    return draftValue !== savedValue;
  }

  function isTaskFieldAdded() {
    if (!taskModalRowId) {
      return false;
    }
    const row = rows.find((entry) => entry.id === taskModalRowId);
    return Boolean(row && isAddedRow(row));
  }

  function saveTaskDraft() {
    const row = rows.find((entry) => entry.id === taskModalRowId);
    if (
      taskModalIsEditable &&
      row &&
      JSON.stringify(row.task) !== JSON.stringify(taskDraft)
    ) {
      updateRow(row.id, "task", {
        ...taskDraft,
        routeItems: taskDraft.routeItems.length ? taskDraft.routeItems : [""],
      });
    }
    setTaskModalRowId(null);
  }

  function moveRow(index, direction) {
    setRows((currentRows) => {
      const row = currentRows[index];
      if (!row || row.isSubRow) {
        return currentRows;
      }

      const groups = currentRows
        .filter((candidate) => !candidate.isSubRow)
        .map((parent) => [
          parent,
          ...currentRows.filter((candidate) => candidate.parentId === parent.id),
        ]);
      const groupIndex = groups.findIndex(([parent]) => parent.id === row.id);
      const targetIndex = groupIndex + direction;
      if (targetIndex < 0 || targetIndex >= groups.length) {
        return currentRows;
      }

      [groups[groupIndex], groups[targetIndex]] = [
        groups[targetIndex],
        groups[groupIndex],
      ];
      return groups.flat();
    });
    markChanged();
  }

  function deleteRow(id) {
    if (!window.confirm("Remove this row from the schedule?")) {
      return;
    }

    setRows((currentRows) =>
      currentRows
        .filter((row) => row.id !== id)
        .map((row) =>
          row.parentId === id ? { ...row, isSubRow: false, parentId: null } : row,
        ),
    );
    setEditingRows((currentRows) => {
      const nextRows = new Set(currentRows);
      nextRows.delete(id);
      return nextRows;
    });
    markChanged();
  }

  function cancelChanges() {
    if (!window.confirm("Discard all unsaved changes?")) {
      return;
    }

    const saved = savedSchedule.current;
    setName(saved.name);
    setMonth(saved.month);
    setAdvance(saved.advance);
    setRows(saved.rows.map((row) => ({ ...row })));
    setEditingRows(new Set());
    setIsEditMode(false);
    changeVersion.current += 1;
    setIsDirty(false);
    setSaveMessage("Unsaved changes were discarded.");
    setSaveError(false);
  }

  async function saveSchedule() {
    if (!name.trim()) {
      setSaveMessage("Enter a name before saving.");
      setSaveError(true);
      return;
    }
    if (!month) {
      setSaveMessage("Choose a month before saving.");
      setSaveError(true);
      return;
    }

    const savedVersion = changeVersion.current;
    const saveSnapshot = {
      name: name.trim(),
      month,
      advance,
      rows: rows.map((row) => ({ ...row })),
    };
    setIsSaving(true);
    setSaveMessage("");
    setSaveError(false);

    try {
      const response = await fetch("/api/schedules", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...saveSnapshot,
          previousName: savedSchedule.current.name,
          previousMonth: savedSchedule.current.month,
          rows: saveSnapshot.rows.map(
            ({ id: _id, parentId: _parentId, ...row }) => ({
              ...row,
              task: JSON.stringify(row.task),
            }),
          ),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error ?? "Could not save the schedule.");
      }

      savedSchedule.current = saveSnapshot;
      if (changeVersion.current === savedVersion) {
        setIsDirty(false);
        setIsEditMode(false);
        setEditingRows(new Set());
        setSaveMessage("Saved to the database.");
      } else {
        setSaveMessage("Saved. New changes are still unsaved.");
      }
    } catch (error) {
      setSaveMessage(`Save failed: ${error.message}`);
      setSaveError(true);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main>
      <header className="page-header">
        <div className="nav-start">
          <button
            aria-controls="schedule-sidebar"
            aria-expanded={isSidebarOpen}
            aria-label={isSidebarOpen ? "Close sidebar" : "Open sidebar"}
            className="nav-menu-toggle"
            onClick={() =>
              isSidebarOpen ? closeSidebar() : openSidebar()
            }
            type="button"
          >
            <svg
              aria-hidden="true"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>
          <span className="nav-title">Loading Schedule</span>
        </div>
      </header>
      <div
        className={`sidebar-overlay${isSidebarClosing ? " is-closing" : ""}`}
        hidden={!isSidebarOpen}
      >
        <button
          aria-label="Close sidebar"
          className="sidebar-backdrop"
          onClick={closeSidebar}
          type="button"
        />
        <aside
          aria-labelledby="sidebar-title"
          aria-modal="true"
          className="schedule-sidebar"
          id="schedule-sidebar"
          role="dialog"
        >
          <div className="sidebar-header">
            <h2 id="sidebar-title">Menu</h2>
          </div>
          <nav aria-label="Sidebar menu" className="sidebar-nav">
            <button
              aria-current={
                activeTripMenu === "" ? "page" : undefined
              }
              className={`sidebar-menu-item ${
                activeTripMenu === "" ? "is-active" : ""
              }`}
              onClick={() => switchTripMenu("")}
              type="button"
            >
              <svg
                aria-hidden="true"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 5h16v14H4V5Zm4 0v14m4-10h4m-4 4h4"
                />
              </svg>
              <span className="sidebar-menu-label">Daily Trip</span>
            </button>
            <button
              aria-controls="trip-submenu"
              aria-expanded={isTripSubmenuOpen}
              className={`sidebar-menu-item ${
                isTripSubmenuOpen || activeTripMenu ? "is-active" : ""
              }`}
              onClick={() => setIsTripSubmenuOpen((isOpen) => !isOpen)}
              type="button"
            >
              <svg
                aria-hidden="true"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"
                />
              </svg>
              <span className="sidebar-menu-label">List Trip</span>
              <svg
                aria-hidden="true"
                className={`sidebar-menu-chevron ${
                  isTripSubmenuOpen ? "is-open" : ""
                }`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m9 18 6-6-6-6"
                />
              </svg>
            </button>
            {isTripSubmenuOpen && (
              <div className="sidebar-submenu" id="trip-submenu">
                {["TF Value Mart", "Preffered & Furi", "Shopee"].map(
                  (tripName) => (
                    <button
                      aria-current={
                        activeTripMenu === tripName ? "page" : undefined
                      }
                      className={`sidebar-submenu-item ${
                        activeTripMenu === tripName ? "is-active" : ""
                      }`}
                      key={tripName}
                      onClick={() => switchTripMenu(tripName)}
                      type="button"
                    >
                      {tripName}
                    </button>
                  ),
                )}
              </div>
            )}
          </nav>
        </aside>
      </div>

      {tripMenuNames.includes(activeTripMenu) ? (
        <section className="tf-value-page" aria-label="TF Value Mart entries">
          <div className="table-heading tf-value-heading">
            <h1>{activeTripMenu}</h1>
            <p className="subtitle">Manage salary, state and location details.</p>
          </div>
          <div className="table-card tf-value-card">
            <div className="table-toolbar tf-value-toolbar">
              <div className="trip-filter">
                <svg
                  aria-hidden="true"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m21 21-4.35-4.35m1.35-5.15a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Z"
                  />
                </svg>
                <input
                  aria-label="Search trip list"
                  onChange={(event) => setTripFilterQuery(event.target.value)}
                  placeholder="Search salary, state or location"
                  type="search"
                  value={tripFilterQuery}
                />
                {tripFilterQuery && (
                  <button
                    aria-label="Clear trip filter"
                    className="trip-filter-clear"
                    onClick={() => setTripFilterQuery("")}
                    type="button"
                  >
                    <svg
                      aria-hidden="true"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M6 6l12 12M18 6 6 18"
                      />
                    </svg>
                  </button>
                )}
              </div>
              <div className="trip-toolbar-actions">
                <button
                  aria-label="Print TF Value Mart table"
                  className="print-button"
                  onClick={() => window.print()}
                  title="Print table"
                  type="button"
                >
                  <svg
                    aria-hidden="true"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M7 8V3h10v5M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2m-10-3h10v7H7v-7Z"
                    />
                  </svg>
                </button>
                <button
                  aria-label={isTfEditMode ? "Exit edit mode" : "Enter edit mode"}
                  aria-pressed={isTfEditMode}
                  className={`edit-mode-button${isTfEditMode ? " is-editing" : ""}`}
                  onClick={() =>
                    setTripEditByName((current) => ({
                      ...current,
                      [activeTripMenu]: !current[activeTripMenu],
                    }))
                  }
                  title={isTfEditMode ? "Exit edit mode" : "Edit table"}
                  type="button"
                >
                  <svg
                    aria-hidden="true"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  >
                    {isTfEditMode ? (
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="m5 12 4 4L19 6"
                      />
                    ) : (
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="m16 4 4 4M4 20l4.5-1 11-11a2.1 2.1 0 0 0-3-3l-11 11L4 20Z"
                      />
                    )}
                  </svg>
                </button>
                {isTfEditMode && (
                  <button
                    aria-label="Add row"
                    className="add-row"
                    onClick={addTfRow}
                    title="Add row"
                    type="button"
                  >
                    <svg
                      aria-hidden="true"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 5v14m-7-7h14"
                      />
                    </svg>
                  </button>
                )}
              </div>
            </div>
            <div className="table-scroll tf-value-table-scroll">
              <table className="tf-value-table">
                <thead>
                  <tr>
                    <th scope="col">Salary</th>
                    <th scope="col">State</th>
                    <th scope="col">Location</th>
                    {isTfEditMode && (
                      <th className="tf-action-header" scope="col">Action</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {filteredTfRows.length === 0 ? (
                    <tr>
                      <td
                        className="empty-state"
                        colSpan={isTfEditMode ? 4 : 3}
                      >
                        {normalizedTripFilter
                          ? "No matching trip entries."
                          : isTfEditMode
                            ? "No entries yet. Select Add row to get started."
                            : "No entries yet."}
                      </td>
                    </tr>
                  ) : (
                    filteredTfRows.map((row) => (
                      <tr key={row.id}>
                        <td>
                          {isTfEditMode ? (
                            <input
                              aria-label="Salary"
                              className={`tf-table-input ${
                                isAddedTfRow(row)
                                  ? "is-added"
                                  : isTfFieldChanged(row, "salary")
                                    ? "is-unsaved"
                                    : ""
                              }`}
                              min="0"
                              onChange={(event) =>
                                updateTfRow(row.id, "salary", event.target.value)
                              }
                              placeholder="0.00"
                              step="0.01"
                              type="number"
                              value={row.salary}
                            />
                          ) : (
                            <span
                              className={
                                isAddedTfRow(row)
                                  ? "is-added"
                                  : isTfFieldChanged(row, "salary")
                                    ? "is-unsaved"
                                    : ""
                              }
                            >
                              {row.salary ? `RM ${formatAmount(row.salary)}` : "-"}
                            </span>
                          )}
                        </td>
                        <td>
                          {isTfEditMode ? (
                            <select
                              aria-label="State"
                              className={`tf-location-select ${
                                isAddedTfRow(row)
                                  ? "is-added"
                                  : isTfFieldChanged(row, "state")
                                    ? "is-unsaved"
                                    : ""
                              }`}
                              onChange={(event) =>
                                updateTfRow(row.id, "state", event.target.value)
                              }
                              value={row.state}
                            >
                              {malaysiaStateOptions.map((state) => (
                                <option key={state} value={state}>
                                  {state}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span
                              className={
                                isAddedTfRow(row)
                                  ? "is-added"
                                  : isTfFieldChanged(row, "state")
                                    ? "is-unsaved"
                                    : ""
                              }
                            >
                              {row.state || "-"}
                            </span>
                          )}
                        </td>
                        <td>
                          {isTfEditMode ? (
                            <div className="tf-location-editor">
                              <ol className="tf-location-items">
                                {row.locations.map((location, locationIndex) => (
                                  <li className="tf-location-item" key={locationIndex}>
                                    <input
                                      aria-label={`Location item ${locationIndex + 1}`}
                                      className={`tf-table-input ${
                                        isAddedTfRow(row)
                                          ? "is-added"
                                          : isTfFieldChanged(row, "locations")
                                            ? "is-unsaved"
                                            : ""
                                      }`}
                                      onChange={(event) =>
                                        updateTfLocation(
                                          row.id,
                                          locationIndex,
                                          event.target.value,
                                        )
                                      }
                                      placeholder="Enter location"
                                      type="text"
                                      value={location}
                                    />
                                    <div className="tf-location-actions">
                                      {row.locations.length > 1 && (
                                        <button
                                          aria-label={`Remove location item ${locationIndex + 1}`}
                                          className="tf-location-remove"
                                          onClick={() =>
                                            removeTfLocation(row.id, locationIndex)
                                          }
                                          type="button"
                                        >
                                          <svg
                                            aria-hidden="true"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                          >
                                            <path
                                              strokeLinecap="round"
                                              strokeLinejoin="round"
                                              d="M5 12h14"
                                            />
                                          </svg>
                                        </button>
                                      )}
                                      <button
                                        aria-label={`Add location item after item ${locationIndex + 1}`}
                                        className="tf-location-add"
                                        onClick={() => addTfLocation(row.id)}
                                        type="button"
                                      >
                                        <svg
                                          aria-hidden="true"
                                          fill="none"
                                          viewBox="0 0 24 24"
                                          stroke="currentColor"
                                          strokeWidth="2"
                                        >
                                          <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="M12 5v14m-7-7h14"
                                          />
                                        </svg>
                                      </button>
                                    </div>
                                  </li>
                                ))}
                              </ol>
                            </div>
                          ) : (
                            row.locations.some((location) => location.trim()) ? (
                              <ol
                                className={`tf-location-list ${
                                  isAddedTfRow(row)
                                    ? "is-added"
                                    : isTfFieldChanged(row, "locations")
                                      ? "is-unsaved"
                                      : ""
                                }`}
                              >
                                {row.locations
                                  .filter((location) => location.trim())
                                  .map((location, locationIndex) => (
                                    <li key={`${location}-${locationIndex}`}>{location}</li>
                                  ))}
                              </ol>
                            ) : (
                              <span>-</span>
                            )
                          )}
                        </td>
                        {isTfEditMode && (
                          <td className="tf-action-cell">
                            <div className="row-actions">
                              <button
                                aria-label="Move row up"
                                className="row-action"
                                disabled={
                                  tfRows.findIndex((entry) => entry.id === row.id) === 0
                                }
                                onClick={() => moveTfRow(row.id, -1)}
                                title="Move up"
                                type="button"
                              >
                                <svg
                                  aria-hidden="true"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M6 15l6-6 6 6"
                                  />
                                </svg>
                              </button>
                              <button
                                aria-label="Move row down"
                                className="row-action"
                                disabled={
                                  tfRows.findIndex((entry) => entry.id === row.id) ===
                                  tfRows.length - 1
                                }
                                onClick={() => moveTfRow(row.id, 1)}
                                title="Move down"
                                type="button"
                              >
                                <svg
                                  aria-hidden="true"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M6 9l6 6 6-6"
                                  />
                                </svg>
                              </button>
                              <button
                                aria-label="Delete row"
                                className="delete-row"
                                onClick={() => deleteTfRow(row.id)}
                                title="Delete row"
                                type="button"
                              >
                                <svg
                                  aria-hidden="true"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                  strokeWidth="1.8"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M4 7h16m-10 4v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3"
                                  />
                                </svg>
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <footer className="table-footer">
              <span>{tfRows.length} {tfRows.length === 1 ? "entry" : "entries"}</span>
            </footer>
          </div>
        </section>
      ) : (
        <>
      <div className="table-heading">
        <h1>Daily Trip Record</h1>
        <p className="subtitle">
          Manage truck details, locations, and payments.
        </p>
      </div>
      <section className="table-card" aria-label="Loading schedule entries">
        <div className="schedule-details">
          <label className="schedule-field name-field">
            <span>Name:</span>
            <input
              className={`${isEditMode ? "is-editing" : "is-readonly"} ${
                isDirty && name !== savedSchedule.current.name
                  ? "is-unsaved"
                  : ""
              }`}
              disabled={isLoading}
              onChange={(event) => {
                setName(event.target.value);
                markChanged();
              }}
              placeholder="Enter name"
              readOnly={!isEditMode}
              required
              type="text"
              value={name}
            />
            <span
              className={`schedule-print-value ${
                isDirty && name !== savedSchedule.current.name
                  ? "is-unsaved"
                  : ""
              }`}
            >
              {name}
            </span>
          </label>
          <label className="schedule-field month-field">
            <span>Month:</span>
            <input
              className={`${isEditMode ? "is-editing" : "is-readonly"} ${
                isDirty && advance !== savedSchedule.current.advance
                  ? "is-unsaved"
                  : ""
              }`}
              disabled={isLoading || isSaving}
              onChange={(event) => loadMonthSchedule(event.target.value)}
              readOnly={!isEditMode}
              required
              type="month"
              value={month}
            />
            <span className="schedule-print-value">{formatPrintMonth(month)}</span>
          </label>
          <label className="schedule-field advance-field">
            <span>Advance:</span>
            <input
              className={isEditMode ? "is-editing" : "is-readonly"}
              disabled={isLoading}
              min="0"
              onChange={(event) => {
                setAdvance(event.target.value);
                markChanged();
              }}
              placeholder="0.00"
              readOnly={!isEditMode}
              step="0.01"
              type="number"
              value={advance}
            />
            <span
              className={`schedule-print-value ${
                isDirty && advance !== savedSchedule.current.advance
                  ? "is-unsaved"
                  : ""
              }`}
            >
              RM {formatAmount(advance) || "0"}
            </span>
          </label>
          <div className="schedule-field subtotal-field">
            <span>Subtotal:</span>
            <span className="schedule-print-value">
              RM {formatAmount(subtotal) || "0"}
            </span>
          </div>
        </div>
        <div className="table-toolbar">
          <button
            aria-label="Print schedule"
            className="print-button"
            onClick={() => window.print()}
            title="Print schedule"
            type="button"
          >
            <svg
              aria-hidden="true"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M7 8V3h10v5M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2m-10-3h10v7H7v-7Z"
              />
            </svg>
          </button>
          <button
            aria-label={isEditMode ? "Exit edit mode" : "Enter edit mode"}
            aria-pressed={isEditMode}
            className={`edit-mode-button${isEditMode ? " is-editing" : ""}`}
            disabled={isLoading || isSaving}
            onClick={toggleEditMode}
            title={isEditMode ? "Exit edit mode" : "Edit name, month, advance and table"}
            type="button"
          >
            <svg
              aria-hidden="true"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              {isEditMode ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m5 12 4 4L19 6"
                />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m16 4 4 4M4 20l4.5-1 11-11a2.1 2.1 0 0 0-3-3l-11 11L4 20Z"
                />
              )}
            </svg>
          </button>
          {isEditMode && (
          <button
            aria-label="Add row"
            className="add-row"
            onClick={addRow}
            title="Add row"
            type="button"
          >
            <svg
              aria-hidden="true"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 5v14m-7-7h14"
              />
            </svg>
          </button>
          )}
        </div>
        <div className="table-scroll">
          <table>
            <colgroup>
              <col className="print-col-number" />
              <col className="print-col-date" />
              <col className="print-col-truck" />
              <col className="print-col-company" />
              <col className="print-col-location" />
              <col className="print-col-salary" />
              <col className="print-col-additional-pay" />
              <col className="task-column" />
              <col className="print-col-remark" />
              {isEditMode && <col className="action-column" />}
            </colgroup>
            <thead>
              <tr>
                <th scope="col">No</th>
                {fields.map((field) => (
                  <th key={field.name} scope="col">
                    {field.label}
                  </th>
                ))}
                <th className="screen-only task-column" scope="col">
                  TASK
                </th>
                <th scope="col">Remark</th>
                {isEditMode && (
                  <th className="screen-only action-column" scope="col">
                    Action
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td
                    className="empty-state screen-only"
                    colSpan={isEditMode ? 10 : 9}
                  >
                    No schedule entries yet. Select “Add row” to get started.
                  </td>
                  <td className="empty-state print-only" colSpan={8}>
                    No schedule entries yet. Select “Add row” to get started.
                  </td>
                  {isEditMode && <td className="screen-only action-column" />}
                </tr>
              ) : (
                rows.map((row, index) => (
                  <tr key={row.id}>
                    <td className="row-number">
                      {row.isSubRow
                        ? ""
                        : rows
                            .slice(0, index + 1)
                            .filter((entry) => !entry.isSubRow).length}
                    </td>
                    {fields.map((field) => {
                      const isReadOnly =
                        !editingRows.has(row.id) ||
                        (row.isSubRow && field.name === "loadingDate");
                      return (
                        <td
                          className={
                            field.name === "loadingDate" ? "date-cell" : undefined
                          }
                          key={field.name}
                        >
                          <input
                            aria-label={field.label}
                            className={`${field.className ?? ""} row-field ${
                              isReadOnly ? "is-readonly" : "is-editing"
                            } ${
                              isAddedRow(row)
                                ? "is-added"
                                : isFieldUnsaved(row, field.name)
                                  ? "is-unsaved"
                                  : ""
                            }`}
                            disabled={
                              isLoading ||
                              (row.isSubRow && field.name === "loadingDate")
                            }
                            min={field.type === "number" ? "0" : undefined}
                            onChange={(event) =>
                              updateRow(row.id, field.name, event.target.value)
                            }
                            placeholder={field.placeholder}
                            readOnly={!editingRows.has(row.id)}
                            step={field.type === "number" ? "0.01" : undefined}
                            tabIndex={isReadOnly ? -1 : 0}
                            type={field.type ?? "text"}
                            value={row[field.name]}
                          />
                          {field.type === "number" && (
                            <span
                              className={`print-amount ${
                                isAddedRow(row)
                                  ? "is-added"
                                  : isFieldUnsaved(row, field.name)
                                    ? "is-unsaved"
                                    : ""
                              }`}
                            >
                              {formatAmount(row[field.name])}
                            </span>
                          )}
                          {field.name === "loadingDate" && (
                            <span
                              className={`print-date ${
                                isAddedRow(row)
                                  ? "is-added"
                                  : isFieldUnsaved(row, "loadingDate")
                                    ? "is-unsaved"
                                    : ""
                              }`}
                            >
                              {formatLoadDate(row.loadingDate)}
                            </span>
                          )}
                        </td>
                      );
                    })}
                    <td className="screen-only task-column">
                      <button
                        aria-label={`View task details for row ${index + 1}`}
                        className={`task-view-button ${
                          isAddedRow(row)
                            ? "is-added"
                            : isFieldUnsaved(row, "task")
                              ? "is-unsaved"
                              : ""
                        }`}
                        disabled={isLoading}
                        onClick={() => openTaskModal(row)}
                        title="View task details"
                        type="button"
                      >
                        <svg
                          aria-hidden="true"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <circle cx="12" cy="12" r="9" />
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M12 11v5m0-8h.01"
                          />
                        </svg>
                      </button>
                    </td>
                    <td>
                      <textarea
                        aria-label="Remark"
                        className={`row-field remark-field ${
                          editingRows.has(row.id) ? "is-editing" : "is-readonly"
                        } ${
                          isAddedRow(row)
                            ? "is-added"
                            : isFieldUnsaved(row, "remark")
                              ? "is-unsaved"
                              : ""
                        }`}
                        disabled={isLoading}
                        onChange={(event) =>
                          updateRow(row.id, "remark", event.target.value)
                        }
                        placeholder="Add a remark"
                        readOnly={!editingRows.has(row.id)}
                        rows="1"
                        tabIndex={editingRows.has(row.id) ? 0 : -1}
                        value={row.remark}
                      />
                      <span
                        className={`print-remark ${
                          isAddedRow(row)
                            ? "is-added"
                            : isFieldUnsaved(row, "remark")
                              ? "is-unsaved"
                              : ""
                        }`}
                      >
                        {row.remark}
                      </span>
                    </td>
                    {isEditMode && (
                    <td className="screen-only action-column">
                      <div className="row-actions">
                        <button
                          aria-label={`Add sub-row for row ${
                            rows
                              .slice(0, index + 1)
                              .filter((entry) => !entry.isSubRow).length
                          }`}
                          className="row-action"
                          disabled={isLoading || row.isSubRow}
                          onClick={() => addSubRow(row.id)}
                          title="Add sub-row for the same day"
                          type="button"
                        >
                          <svg aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m-7-7h14" />
                          </svg>
                        </button>
                        <button
                          aria-label={`Move row ${index + 1} up`}
                          className="row-action"
                          disabled={
                            isLoading ||
                            row.isSubRow ||
                            rows
                              .slice(0, index)
                              .every((entry) => entry.isSubRow)
                          }
                          onClick={() => moveRow(index, -1)}
                          title="Move up"
                          type="button"
                        >
                          <svg aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 15l6-6 6 6" />
                          </svg>
                        </button>
                        <button
                          aria-label={`Move row ${index + 1} down`}
                          className="row-action"
                          disabled={
                            isLoading ||
                            row.isSubRow ||
                            rows
                              .slice(index + 1)
                              .every((entry) => entry.isSubRow)
                          }
                          onClick={() => moveRow(index, 1)}
                          title="Move down"
                          type="button"
                        >
                          <svg aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
                          </svg>
                        </button>
                      <button
                        aria-label={`Delete row ${index + 1}`}
                        className="delete-row"
                        disabled={isLoading}
                        onClick={() => deleteRow(row.id)}
                        title="Delete row"
                        type="button"
                      >
                        <svg
                          aria-hidden="true"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth="1.8"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M4 7h16m-10 4v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3"
                          />
                        </svg>
                      </button>
                      </div>
                    </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
            <tfoot className="schedule-totals">
              <tr>
                <th className="totals-label" colSpan={5} scope="row">
                  Total
                </th>
                <td>{formatAmount(totalSalary) || "0"}</td>
                <td>{formatAmount(totalAdditionalPay) || "0"}</td>
                <td className="screen-only task-column" />
                <td />
                {isEditMode && <td className="action-column" />}
              </tr>
            </tfoot>
          </table>
        </div>
        <footer className="table-footer">
          <span aria-live="polite">
            {rows.length} {rows.length === 1 ? "entry" : "entries"}
          </span>
          <span
            className={saveError ? "save-status is-error" : "save-status"}
            role="status"
          >
            {isLoading
              ? "Loading the latest saved schedule..."
              : saveMessage || "Enter details directly in the table."}
          </span>
        </footer>
      </section>
      </>
      )}
      {taskModalRowId !== null && (
        <div
          className="task-modal-overlay"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setTaskModalRowId(null);
            }
          }}
        >
          <section
            aria-labelledby="task-modal-title"
            aria-modal="true"
            className="task-modal"
            ref={taskModalRef}
            role="dialog"
          >
            <header className="task-modal-heading">
              <nav aria-label="Task modal navigation" className="task-modal-nav">
                <h2 id="task-modal-title">
                  {taskDraft.format === "tf" ? "Task TF" : "Task Proton"}
                </h2>
                {!taskModalIsEditable && (
                  <div className="task-modal-heading-actions">
                    <button
                      aria-label="Copy task text"
                      className="task-copy-button"
                      data-html2canvas-ignore="true"
                      onClick={copyTaskText}
                      title="Copy task text"
                      type="button"
                    >
                      <svg
                        aria-hidden="true"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      >
                        <rect height="13" rx="2" width="11" x="8" y="8" />
                        <path
                          d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                    <button
                      aria-label="Download task screenshot"
                      className="task-screenshot-button"
                      data-html2canvas-ignore="true"
                      disabled={isCapturingTaskScreenshot}
                      onClick={downloadTaskScreenshot}
                      title="Download task screenshot"
                      type="button"
                    >
                      <svg
                        aria-hidden="true"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      >
                        <path
                          d="M4 8.5h3l1.5-2h7l1.5 2h3v10H4v-10Z"
                          strokeLinejoin="round"
                        />
                        <circle cx="12" cy="13.5" r="3.25" />
                      </svg>
                    </button>
                  </div>
                )}
                {taskModalIsEditable && (
                  <label className="task-format-control">
                    <span>Format:</span>
                    <select
                      className="task-format-select"
                      onChange={(event) =>
                        updateTaskDraft("format", event.target.value)
                      }
                      value={taskDraft.format}
                    >
                      <option value="proton">Task Proton</option>
                      <option value="tf">Task TF</option>
                    </select>
                  </label>
                )}
              </nav>
            </header>
            <div className="task-modal-body">
            {taskModalIsEditable ? (
              <div className="task-form">
                {taskFieldsByFormat[taskDraft.format].map((field) => (
                  <label className="task-modal-field" key={field.name}>
                    <span>{field.label}:</span>
                    <input
                      className={`task-form-input ${
                        isTaskFieldAdded()
                          ? "is-added"
                          : isTaskFieldUnsaved(field.name)
                            ? "is-unsaved"
                            : ""
                      }`}
                      inputMode={field.inputMode}
                      maxLength={field.maxLength}
                      onChange={(event) =>
                        updateTaskDraft(field.name, event.target.value)
                      }
                      placeholder={field.placeholder}
                      type={field.type ?? "text"}
                      value={formatTaskInputValue(field, taskDraft[field.name])}
                    />
                  </label>
                ))}
                <label className="task-modal-field">
                  <span>Routes:</span>
                  <input
                    className={`task-form-input ${
                      isTaskFieldAdded()
                        ? "is-added"
                        : isTaskFieldUnsaved("routes")
                          ? "is-unsaved"
                          : ""
                    }`}
                    maxLength={1000}
                    onChange={(event) =>
                      updateTaskDraft("routes", event.target.value)
                    }
                    type="text"
                    value={taskDraft.routes}
                  />
                </label>
                <div className="task-routes-section">
                  <ol aria-label="Task list" className="task-routes-list">
                    {taskDraft.routeItems.map((route, index) => (
                      <li className="task-route-item" key={index}>
                        <span aria-hidden="true">{index + 1}.</span>
                        <input
                          aria-label={`Task list item ${index + 1}`}
                          className={`task-form-input ${
                            isTaskFieldAdded()
                              ? "is-added"
                              : isTaskFieldUnsaved("routeItems")
                                ? "is-unsaved"
                                : ""
                          }`}
                          maxLength={1000}
                          onChange={(event) =>
                            updateTaskRoute(index, event.target.value)
                          }
                          type="text"
                          value={route}
                        />
                        {taskDraft.routeItems.length > 1 && (
                          <button
                            aria-label={`Remove task list item ${index + 1}`}
                            className="task-route-remove"
                            onClick={() => removeTaskRoute(index)}
                            type="button"
                          >
                            Remove
                          </button>
                        )}
                      </li>
                    ))}
                  </ol>
                  <button
                    className="task-route-add"
                    onClick={addTaskRoute}
                    type="button"
                  >
                    + Add item
                  </button>
                </div>
                {taskDraft.format === "proton" && (
                  <label className="task-modal-field task-total-do">
                    <span>Total DO:</span>
                    <input
                      className={`task-form-input ${
                        isTaskFieldAdded()
                          ? "is-added"
                          : isTaskFieldUnsaved("totalDO")
                            ? "is-unsaved"
                            : ""
                      }`}
                      maxLength={200}
                      onChange={(event) =>
                        updateTaskDraft("totalDO", event.target.value)
                      }
                      type="text"
                      value={taskDraft.totalDO}
                    />
                  </label>
                )}
              </div>
            ) : (
              <div className="task-view">
                {[
                  ...taskFieldsByFormat[taskDraft.format].map((field) => [
                    `${field.label}:`,
                    formatTaskFieldValue(field, taskDraft[field.name]),
                  ]),
                  ["Routes:", taskDraft.routes],
                ].map(([label, value]) => (
                  <div className="task-view-row" key={label}>
                    <span>{label}</span>
                    <span>{value || "—"}</span>
                  </div>
                ))}
                {taskDraft.routeItems.some((route) => route.trim()) && (
                  <ol className="task-view-list">
                    {taskDraft.routeItems
                      .filter((route) => route.trim())
                      .map((route, index) => (
                        <li key={`${route}-${index}`}>
                          {formatTaskRoute(route, taskDraft.format)}
                        </li>
                      ))}
                  </ol>
                )}
                {taskDraft.format === "proton" && (
                  <div className="task-view-row task-view-total-do">
                    <span>Total DO:</span>
                    <span>{taskDraft.totalDO || "—"}</span>
                  </div>
                )}
              </div>
            )}
            </div>
            <footer className="task-modal-actions">
                {taskScreenshotError && (
                  <span
                    className="task-screenshot-error"
                    data-html2canvas-ignore="true"
                    role="status"
                  >
                    {taskScreenshotError}
                  </span>
                )}
                {taskCopyStatus && (
                  <span
                    className={
                      taskCopyError
                        ? "task-screenshot-error"
                        : "task-copy-status"
                    }
                    data-html2canvas-ignore="true"
                    role="status"
                  >
                    {taskCopyStatus}
                  </span>
                )}
                {taskModalIsEditable && (
                  <>
                    <button
                      className="task-modal-cancel"
                      onClick={() => setTaskModalRowId(null)}
                      type="button"
                    >
                      Cancel
                    </button>
                    <button
                      className="task-modal-save"
                      onClick={saveTaskDraft}
                      type="button"
                    >
                      Done
                    </button>
                  </>
                )}
                {!taskModalIsEditable && (
                  <button
                    className="task-modal-cancel"
                    onClick={() => setTaskModalRowId(null)}
                    type="button"
                  >
                    Close
                  </button>
                )}
            </footer>
          </section>
        </div>
      )}
      {(isDirty || (tripMenuNames.includes(activeTripMenu) && isTfDirty)) && (
        <div className="save-actions">
          <button
            className="cancel-button"
            disabled={isSaving || isLoading || isTripLoading}
            onClick={
              tripMenuNames.includes(activeTripMenu)
                ? cancelTfChanges
                : cancelChanges
            }
            type="button"
          >
            Cancel
          </button>
          <button
            aria-busy={isSaving}
            className="save-button"
            disabled={isSaving || isLoading || isTripLoading}
            onClick={
              tripMenuNames.includes(activeTripMenu)
                ? saveTfChanges
                : saveSchedule
            }
            type="button"
          >
            {isSaving ? "Saving..." : "Save"}
          </button>
        </div>
      )}
    </main>
  );
}

export default App;
