import {
    ALL_EVENTS,
    DefaultEventMap,
    EventMapVoid,
    IEventListener,
    PointerHoldEvent,
    PointerHoldOptions,
} from "./Events.js";
import {
    ComponentType,
    EventBusEvent,
    IChildren,
    IComponent,
    IComponentFactory,
    IDisposable, // eslint-disable-line @typescript-eslint/no-unused-vars
    IElementComponent,
    IElementVoidComponent,
    IElementWithChildrenComponent,
    IEventBus,
    IFragment,
    IGlobalDOMAttributes,
    IIsElementComponent,
    INodeComponent
} from "./Interfaces.js";
import {
    AnyObject,
    AnyType,
    AutoCapitalizeAttrValues,
    ContentEditableAttrValues,
    CSSPropertyNames,
    CSSStyleDeclarations,
    DirAttrValues,
    EnterKeyHintAttrValues,
    HTMLElementVoid,
    HTMLElementWithChildren,
    HTMLTagsWithNativeTabbing,
    InputModeAttrValues,
    Named,
    NullableBoolean,
    NullableNumber,
    NullableString,
    Phrase,
    Phrases,
    PopoverAttrValues,
    ResizableValues,
    TooltipPosition
} from "./Types.js";
import {
    cid,
    mixin,
    mixinDOMProperties,
    moveNode,
    toKebabCase
} from "./Utils.js";


/**
 * Abstract base implementation of _all_ components.
 * @see {@link IComponent}
 */
export abstract class AComponent implements IComponent {
    /** State of `Disposed` of this component. */
    protected _disposed = false;
    /** Cached class name of this component. */
    protected _className?: string;
    /** Cached parent class of this component. */
    protected _parentClass?: IComponent | null = null;
    /** Content of the pointer of this component.  */
    protected _pointer?: string;

    /** Cached class path of this component. */
    protected _classPath?: string;

    /** @inheritdoc */
    public readonly ComponentType: ComponentType = ComponentType.COMPONENT;

    /** @inheritdoc */
    public get Disposed(): boolean {
        return this._disposed;
    }

    /** @inheritdoc */
    public get ClassName(): string {
        return this._className ?? (this._className = this.constructor.name);
    }

    /** @inheritdoc */
    public get ClassPath(): string {
        return this._classPath ?? (this._classPath = this.getClassPath());
    }

    /** @inheritdoc */
    public get ParentClass(): IComponent | undefined {
        if (this._parentClass === null) {
            const parent: AnyType = Object.getPrototypeOf(Object.getPrototypeOf(this)); // eslint-disable-line @typescript-eslint/no-unsafe-assignment
            this._parentClass = parent instanceof AComponent
                ? parent
                : undefined;
        }
        return this._parentClass;
    }

    /** @inheritdoc */
    public get Pointer(): string | undefined {
        return this._pointer;
    }
    /** @inheritdoc */
    public set Pointer(v: string | undefined) {
        this.pointer(v);
    }

    /** @inheritdoc */
    public pointer(pointer?: string): this {
        this._pointer = pointer;
        return this;
    }

    /** @inheritdoc */
    protected getClassPath(): string {
        const path: string[] = [];
        /* eslint-disable */
        let proto = Object.getPrototypeOf(this);
        while (proto) {
            path.push(proto.constructor.name);
            proto = Object.getPrototypeOf(proto);
        }
        /* eslint-enable */
        return path.reverse().slice(1).join(".");
    }

    /** @inheritdoc */
    public exec(fnc: (...args: AnyType[]) => unknown, thisArg?: unknown, ...args: AnyType[]): this {
        fnc.call(thisArg, ...args); // eslint-disable-line @typescript-eslint/no-unsafe-argument
        return this;
    }

    /** @inheritdoc */
    public dispose(): void {
        this._pointer = undefined;
        this._disposed = true;
    }
}

/**
 * Abstract base implementation of all node or element based components.
 * @see {@link INodeComponent}
 */
export abstract class ANodeComponent<T extends Node, EventMap extends EventMapVoid = DefaultEventMap> extends AComponent implements INodeComponent<T, EventMap> {
    /** The underlying node or element. */
    protected _dom: T;
    /** The parent component. */
    protected _parent?: IElementWithChildrenComponent<HTMLElementWithChildren> = undefined;
    /** An array holding the currently assigned event handlers. */
    protected eventListeners: IEventListener[] = [];

    /** @inheritdoc */
    public get DOM(): T {
        if (this._dom) {
            return this._dom;
        }
        throw new Error(
            this.Disposed
                ? `Instance of '${this.ClassName}' is already disposed of.`
                : `Instance of '${this.ClassName}' is not yet initialized or in an undefined state.`
        );
    }

    /** @inheritdoc */
    public override readonly ComponentType: ComponentType = ComponentType.NODE;

    /** @inheritdoc */
    public get Parent(): IElementWithChildrenComponent<HTMLElementWithChildren> | undefined {
        return this._parent;
    }

    /** @inheritdoc */
    public get Next(): INodeComponent<Node> | undefined {
        const parentChildren = this._parent?.Children;
        if (!parentChildren) {
            return undefined;
        }
        const index = parentChildren.indexOf(<INodeComponent<Node>>this);
        return index < 0 ? undefined : parentChildren[index + 1];
    }

    /** @inheritdoc */
    public get Previous(): INodeComponent<Node> | undefined {
        const parentChildren = this._parent?.Children;
        if (!parentChildren) {
            return undefined;
        }
        const index = parentChildren.indexOf(<INodeComponent<Node>>this);
        return index < 0 ? undefined : parentChildren[index - 1];
    }

    /** @inheritdoc */
    public isContainedIn(component: IElementComponent<HTMLElement>): boolean {
        let parent = this.Parent;
        while (parent) {
            if (parent === component) {
                return true;
            }
            parent = parent.Parent;
        }
        return false;
    }

    /** @inheritdoc */
    public contains(component: INodeComponent<Node>): boolean {
        // Using a 'reversed' `isContainedIn()` is the fastest way. The disadvantage of an
        // 'inappropriate' type cast is accepted in return.
        return component.isContainedIn(<IElementComponent<HTMLElement>><unknown>this);
    }

    /** @inheritdoc */
    public get Connected(): boolean {
        return this._dom.isConnected;
    }

    /** @inheritdoc */
    public get Text(): NullableString {
        return this._dom.textContent;
    }
    /** @inheritdoc */
    public set Text(v: NullableString) {
        this.text(v);
    }

    /** @inheritdoc */
    public text(text: NullableString): this {
        this._dom.textContent = text;
        return this;
    }

    /** @inheritdoc */
    public onBeforeUnmount(): void { /**/ }

    /** @inheritdoc */
    public onDidUnmount(): void {
        this._parent = undefined;
    }

    /** @inheritdoc */
    public onBeforeMount(_parent: IElementWithChildrenComponent<HTMLElementWithChildren>): void { /**  */ }

    /** @inheritdoc */
    public onDidMount(parent: IElementWithChildrenComponent<HTMLElementWithChildren>): void {
        this._parent = parent;
    }

    /** @inheritdoc */
    public get Listeners(): IEventListener[] {
        return this.eventListeners.map(listener => {
            const result: IEventListener = {
                /* eslint-disable jsdoc/require-jsdoc */
                Type: listener.Type,
                Listener: listener.Listener,
                Options: typeof listener.Options === "boolean"
                    ? listener.Options
                    : listener.Options
                        ? { ...listener.Options }
                        : undefined,
                Suspended: listener.Suspended
                /* eslint-enable */
            };
            listener.WrappedListener && (result.WrappedListener = listener.WrappedListener);
            if (listener.AuxiliaryListeners) {
                result.AuxiliaryListeners = listener.AuxiliaryListeners.map(auxListener => {
                    const elem: IEventListener = {
                        /* eslint-disable jsdoc/require-jsdoc */
                        Type: auxListener.Type,
                        Listener: auxListener.Listener,
                        Options: typeof auxListener.Options === "boolean"
                            ? auxListener.Options
                            : auxListener.Options
                                ? { ...auxListener.Options }
                                : undefined,
                        Suspended: auxListener.Suspended,
                        /* eslint-enable */
                    };
                    auxListener.WrappedListener && (elem.WrappedListener = auxListener.WrappedListener);
                    return elem;
                });
            }
            return result;
        });
    }

    /** @inheritdoc */
    public emit(event: Event): this {
        this._dom.dispatchEvent(event);
        return this;
    }

    /** @inheritdoc */
    public dispatch(event: Event): boolean {
        return this._dom.dispatchEvent(event);
    }

    /** @inheritdoc */
    public on<K extends keyof EventMap>(type: K, listener: (this: T, ev: EventMap[K]) => AnyType, options?: boolean | (K extends "pointerhold" ? AddEventListenerOptions & PointerHoldOptions : AddEventListenerOptions)): this {
        const listenerOptions = options === undefined
            ? undefined
            : typeof options === "boolean"
                ? options
                : this.sortEventListenerOptions(options);
        this._dom.addEventListener(<string>type, <EventListener>listener, listenerOptions);
        /* eslint-disable jsdoc/require-jsdoc */
        this.eventListeners.push({
            Type: <string>type,
            Listener: <EventListener>listener,
            Options: listenerOptions,
            Suspended: false,
            AuxiliaryListeners: type === "pointerhold"
                ? PointerHoldEvent.setupAuxiliaryListeners(this, listenerOptions)
                : undefined
        });
        /* eslint-enable */
        return this;
    }

    /** @inheritdoc */
    public once<K extends keyof EventMap>(type: K, listener: (this: T, ev: EventMap[K]) => AnyType, options?: boolean | (K extends "pointerhold" ? AddEventListenerOptions & PointerHoldOptions : AddEventListenerOptions)): this {
        /* eslint-disable jsdoc/require-jsdoc */
        const listenerOptions = options === undefined
            ? { once: true }
            : typeof options === "boolean"
                ? { capture: options, once: true }
                : this.sortEventListenerOptions({ ...options, once: true });
        /* eslint-enable */
        /**
         * For `once()`, wrap the listener in another function to be able to remove the listener
         * after the first execution.
         * @param ev The original event.
         */
        const wrappedListener = (ev: EventMap[K]) => {
            listener.call(this._dom, ev);
            this.off(type, listener, listenerOptions);
        };
        this._dom.addEventListener(<string>type, <EventListener>wrappedListener, listenerOptions);
        /* eslint-disable jsdoc/require-jsdoc */
        this.eventListeners.push({
            Type: <string>type,
            Listener: <EventListener>listener,
            WrappedListener: <EventListener>wrappedListener,
            Options: listenerOptions,
            Suspended: false,
            AuxiliaryListeners: type === "pointerhold"
                ? PointerHoldEvent.setupAuxiliaryListeners(this, listenerOptions)
                : undefined
        });
        /* eslint-enable */
        return this;
    }

    /** @inheritdoc */
    public off<K extends keyof EventMap>(type: K, listener: (this: T, ev: EventMap[K]) => AnyType, options?: boolean | (K extends "pointerhold" ? AddEventListenerOptions & PointerHoldOptions : AddEventListenerOptions)): this {
        const { Index } = this.indexOfEventListener(type, listener, options); // eslint-disable-line jsdoc/require-jsdoc
        if (Index !== -1) {
            const listener = this.eventListeners[Index];
            this._dom.removeEventListener(listener.Type, listener.WrappedListener ?? listener.Listener, listener.Options);
            for (const auxListener of listener.AuxiliaryListeners ?? []) {
                this._dom.removeEventListener(auxListener.Type, auxListener.WrappedListener ?? auxListener.Listener, auxListener.Options);
            }
            this.eventListeners.splice(Index, 1);
        }
        return this;
    }

    /** @inheritdoc */
    public suspend<K extends keyof EventMap>(type: K, listener: (this: T, ev: EventMap[K]) => AnyType, options?: boolean | (K extends "pointerhold" ? AddEventListenerOptions & PointerHoldOptions : AddEventListenerOptions)): this {
        const { Index } = this.indexOfEventListener(type, listener, options, false); // eslint-disable-line jsdoc/require-jsdoc
        if (Index !== -1 && this.eventListeners[Index].Suspended === false) {
            this.eventListeners[Index].Suspended = true;
            for (const auxListener of this.eventListeners[Index].AuxiliaryListeners ?? []) {
                auxListener.Suspended = true;
            }
            this.reinstallEventListeners();
        }
        return this;
    }

    /** @inheritdoc */
    public resume<K extends keyof EventMap>(type: K, listener: (this: T, ev: EventMap[K]) => AnyType, options?: boolean | (K extends "pointerhold" ? AddEventListenerOptions & PointerHoldOptions : AddEventListenerOptions)): this {
        const { Index } = this.indexOfEventListener(type, listener, options, true); // eslint-disable-line jsdoc/require-jsdoc
        if (Index !== -1 && this.eventListeners[Index].Suspended === true) {
            this.eventListeners[Index].Suspended = false;
            for (const auxListener of this.eventListeners[Index].AuxiliaryListeners ?? []) {
                auxListener.Suspended = false;
            }
            this.reinstallEventListeners();
        }
        return this;
    }

    /** @inheritdoc */
    public allEvents(mode: ALL_EVENTS): this {
        switch (mode) {
            case ALL_EVENTS.OFF:
                for (const listener of this.eventListeners) {
                    this._dom.removeEventListener(listener.Type, listener.WrappedListener ?? listener.Listener, listener.Options);
                    for (const auxListener of listener.AuxiliaryListeners ?? []) {
                        this._dom.removeEventListener(auxListener.Type, auxListener.WrappedListener ?? auxListener.Listener, auxListener.Options);
                    }
                }
                this.eventListeners.length = 0;
                break;
            case ALL_EVENTS.SUSPEND:
                for (const listener of this.eventListeners) {
                    listener.Suspended = true;
                    for (const auxListener of listener.AuxiliaryListeners ?? []) {
                        auxListener.Suspended = true;
                    }
                }
                this.reinstallEventListeners();
                break;
            case ALL_EVENTS.RESUME:
                for (const listener of this.eventListeners) {
                    listener.Suspended = false;
                    for (const auxListener of listener.AuxiliaryListeners ?? []) {
                        auxListener.Suspended = false;
                    }
                }
                this.reinstallEventListeners();
                break;
        }
        return this;
    }

    /**
     * Free resources of this component. The normal behavior is that afterwards the component is no
     * longer functional. __Notes:__
     * - Not calling `super.dispose()` at the end is considered to be an error!
     * - A component should always be removed from its parent component (if any) *before* calling
     *   `dispose()` to prevent unwanted side effects during `dispose()`. Due to the inheritance
     *   hierarchy, the component will also be removed from the DOM automatically at some point
     *   (only if `super.dispose()` is used correctly), but nevertheless the removal should be done
     *   as early as possible.
     * - A component must not remove itself from its parent within `dispose()` since this may lead
     *   lead to problems if a component with child components tries to dispose of its children.
     * - __Important:__ The expected behavior of a component with child components is that it also
     *   removes and disposes of all its children when calling `dispose()` on it! Normally this
     *   doesn't have to be implemented for Components that inherit from
     *   `AElementComponentWithChildren` since the implementation of `dispose()` there already does
     *   this. But if a component is derived from AElementComponent and builds its own opaque (set
     *   or tree of) components, `dispose()` _must_ be overridden and it _must_ ensure that all
     *   these self-generated components are disposed of.
     * @see {@link IDisposable.dispose()}
     * @see {@link AElementComponentWithInternalUI}.
     */
    public override dispose(): void {
        this.allEvents(ALL_EVENTS.OFF);
        this._dom?.parentNode?.removeChild(this._dom);
        // @ts-expect-error ---
        this._dom = undefined;
        super.dispose();
    }

    /**
     * Sort the keys of an event listener options object alphabetically.
     * @param listenerOptions The event listener options object.
     * @returns A new object whose keys are sorted alphabetically.
     */
    protected sortEventListenerOptions(listenerOptions: AddEventListenerOptions): AddEventListenerOptions {
        return Object.keys(listenerOptions)
            .sort()
            .reduce(function (sorted: AddEventListenerOptions, key: string) {
                // @ts-expect-error ---
                // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
                sorted[key] = listenerOptions[key];
                return sorted;
            }, {});
    }

    /**
     * Searches an event listener in the internal list of event listeners.
     * @see https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener
     * @param type Event type (click, blur etc.).
     * @param listener Listener function or object.
     * @param options Event listener options.
     * @param suspended If given, only search for listeners where the state of `Suspended` is equal
     * to this parameter.
     * @returns The index of the listener found or `-1` if the listener couldn't be found.
     */
    protected indexOfEventListener<K extends keyof EventMap>(type: K, listener: (this: T, ev: EventMap[K]) => AnyType, options?: boolean | (K extends "pointerhold" ? AddEventListenerOptions & PointerHoldOptions : AddEventListenerOptions), suspended?: boolean): { Index: number; ListenerOptions?: boolean | (K extends "pointerhold" ? AddEventListenerOptions & PointerHoldOptions : AddEventListenerOptions); } { // eslint-disable-line jsdoc/require-jsdoc
        const listenerOptions = options === undefined
            ? undefined
            : typeof options === "boolean"
                ? options
                : this.sortEventListenerOptions(options);
        for (let i = 0; i < this.eventListeners.length; i++) {
            const entry = this.eventListeners[i];
            if (suspended !== undefined && entry.Suspended !== suspended) {
                continue;
            }
            if ((entry.Type === type)
                && (entry.Listener === listener)
                && (JSON.stringify(entry.Options) === JSON.stringify(listenerOptions))) {
                return { Index: i, ListenerOptions: listenerOptions }; // eslint-disable-line jsdoc/require-jsdoc
            }
        }
        return { Index: -1, ListenerOptions: listenerOptions }; // eslint-disable-line jsdoc/require-jsdoc
    }

    /**
     * Removes and adds all event listeners.
     */
    protected reinstallEventListeners(): void {
        for (const listener of this.eventListeners) {
            this._dom.removeEventListener(listener.Type, listener.WrappedListener ?? listener.Listener, listener.Options);
            for (const auxListener of listener.AuxiliaryListeners ?? []) {
                this._dom.removeEventListener(auxListener.Type, auxListener.WrappedListener ?? auxListener.Listener, auxListener.Options);
            }
        }
        for (const listener of this.eventListeners) {
            listener.Suspended || this._dom.addEventListener(listener.Type, listener.WrappedListener ?? listener.Listener, listener.Options);
            for (const auxListener of listener.AuxiliaryListeners ?? []) {
                auxListener.Suspended || this._dom.addEventListener(auxListener.Type, auxListener.WrappedListener ?? auxListener.Listener, auxListener.Options);
            }
        }
    }
}

/**
 * 'Private' helper class for creating DOM text node components without relying on a similar
 * component available elsewhere (e.g. `Text` class exported from `@vanilla-ts/dom/Text.ts`).
 */
class Text<EventMap extends EventMapVoid = DefaultEventMap> extends ANodeComponent<globalThis.Text, EventMap> {
    constructor(text?: string) { // eslint-disable-line jsdoc/require-jsdoc
        super();
        this._dom = document.createTextNode(text ?? "");
    }
}

/**
 * Implementation of `IGlobalDOMAttributes<T>`. Currently these attributes are added as mixins to
 * `AElementComponent` to avoid getting that class really big.
 * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes
 * @see {@link IGlobalDOMAttributes}
 */
export abstract class AGlobalDOMAttributes<T extends HTMLElement, EventMap extends EventMapVoid = DefaultEventMap> extends ANodeComponent<T, EventMap> implements IGlobalDOMAttributes {
    /** Tracks whether the `inert` state was explicitly set through the component API. */
    protected abstract _explicitInert: boolean;
    /** Synchronizes the `inert` state of the component with the underlying DOM element. */
    protected abstract syncInert(): void;

    /** @inheritdoc */
    public get AutoCapitalize(): AutoCapitalizeAttrValues {
        return <AutoCapitalizeAttrValues>this._dom.autocapitalize;
    }
    /** @inheritdoc */
    public set AutoCapitalize(v: AutoCapitalizeAttrValues) {
        this._dom.autocapitalize = v;
    }

    /** @inheritdoc */
    public autoCapitalize(v: AutoCapitalizeAttrValues): this {
        this._dom.autocapitalize = v;
        return this;
    }

    /** @inheritdoc */
    public get AutoCorrect(): boolean {
        return this._dom.autocorrect;
    }
    /** @inheritdoc */
    public set AutoCorrect(v: boolean) {
        this._dom.autocorrect = v;
    }

    /** @inheritdoc */
    public autoCorrect(v: boolean): this {
        this._dom.autocorrect = v;
        return this;
    }

    /** @inheritdoc */
    public get Autofocus(): boolean {
        return this._dom.autofocus;
    }
    /** @inheritdoc */
    public set Autofocus(v: boolean) {
        this._dom.autofocus = v;
    }

    /** @inheritdoc */
    public autofocus(v: boolean): this {
        this._dom.autofocus = v;
        return this;
    }

    /** @inheritdoc */
    public get Clazz(): NullableString {
        return !this._dom.hasAttribute("class") ? null : this._dom.className;
    }
    /** @inheritdoc */
    public set Clazz(v: NullableString) {
        this.clazz(v);
    }

    /** @inheritdoc */
    public clazz(v: NullableString): this {
        v === null || v === "" ? this._dom.removeAttribute("class") : this._dom.className = v;
        return this;
    }

    /** @inheritdoc */
    public get ContentEditable(): ContentEditableAttrValues {
        return <ContentEditableAttrValues>this._dom.contentEditable;
    }
    /** @inheritdoc */
    public set ContentEditable(v: ContentEditableAttrValues) {
        this.contentEditable(v);
    }

    /** @inheritdoc */
    public contentEditable(v: ContentEditableAttrValues): this {
        v === false || v === "" ? this._dom.removeAttribute("contenteditable") : (<ContentEditableAttrValues>this._dom.contentEditable) = v;
        return this;
    }

    /** @inheritdoc */
    public get Dir(): DirAttrValues {
        return !this._dom.hasAttribute("dir") ? null : <DirAttrValues>this._dom.dir;
    }
    /** @inheritdoc */
    public set Dir(v: DirAttrValues) {
        this.dir(v);
    }

    /** @inheritdoc */
    public dir(v: DirAttrValues): this {
        v === null || v === "" ? this._dom.removeAttribute("dir") : this._dom.dir = v;
        return this;
    }

    /** @inheritdoc */
    public get Draggable(): boolean {
        return this._dom.draggable;
    }
    /** @inheritdoc */
    public set Draggable(v: boolean) {
        this.draggable(v);
    }

    /** @inheritdoc */
    public draggable(v: boolean): this {
        v === false ? this._dom.removeAttribute("draggable") : this._dom.draggable = true;
        return this;
    }

    /** @inheritdoc */
    public get EnterKeyHint(): EnterKeyHintAttrValues {
        return !this._dom.hasAttribute("enterkeyhint") ? null : <EnterKeyHintAttrValues>this._dom.enterKeyHint;
    }
    /** @inheritdoc */
    public set EnterKeyHint(v: EnterKeyHintAttrValues) {
        this.enterKeyHint(v);
    }

    /** @inheritdoc */
    public enterKeyHint(v: EnterKeyHintAttrValues): this {
        v === null ? this._dom.removeAttribute("enterkeyhint") : this._dom.enterKeyHint = v;
        return this;
    }

    /** @inheritdoc */
    public get ExportParts(): string[] {
        return !this._dom.hasAttribute("exportparts") ? [] : (this._dom.getAttribute("exportparts") || "").split(",").map(e => e.trim());
    }
    /** @inheritdoc */
    public set ExportParts(v: string[]) {
        this.exportParts(v);
    }

    /** @inheritdoc */
    public exportParts(v: string[]): this {
        if (!v || v.length === 0) {
            this._dom.removeAttribute("exportparts");
        } else {
            this._dom.setAttribute("exportparts", v.map(e => e.trim()).join(","));
        }
        return this;
    }

    /** @inheritdoc */
    public get ID(): NullableString {
        return !this._dom.hasAttribute("id") ? null : this._dom.id;
    }
    /** @inheritdoc */
    public set ID(v: NullableString) {
        this.id(v);
    }

    /** @inheritdoc */
    public id(v: NullableString): this {
        v === null || v === "" ? this._dom.removeAttribute("id") : this._dom.id = v;
        return this;
    }

    /** @inheritdoc */
    public get Inert(): boolean {
        return this._dom.inert;
    }
    /** @inheritdoc */
    public set Inert(v: boolean) {
        this._explicitInert = v;
        this.syncInert();
    }

    /** @inheritdoc */
    public inert(v: boolean): this {
        this._explicitInert = v;
        this.syncInert();
        return this;
    }

    /** @inheritdoc */
    public get InputMode(): InputModeAttrValues {
        return !this._dom.hasAttribute("inputmode") ? null : <InputModeAttrValues>this._dom.inputMode;
    }
    /** @inheritdoc */
    public set InputMode(v: InputModeAttrValues) {
        this.inputMode(v);
    }

    /** @inheritdoc */
    public inputMode(v: InputModeAttrValues): this {
        v === null || v === "" ? this._dom.removeAttribute("inputmode") : this._dom.inputMode = v;
        return this;
    }

    /** @inheritdoc */
    public get Lang(): NullableString {
        return !this._dom.hasAttribute("lang") ? null : this._dom.lang;
    }
    /** @inheritdoc */
    public set Lang(v: NullableString) {
        this.lang(v);
    }

    /** @inheritdoc */
    public lang(v: NullableString): this {
        v === null || v === "" ? this._dom.removeAttribute("lang") : this._dom.lang = v;
        return this;
    }

    /** @inheritdoc */
    public get Nonce(): NullableString {
        return this._dom.nonce;
    }
    /** @inheritdoc */
    public set Nonce(v: NullableString) {
        this.nonce(v);
    }

    /** @inheritdoc */
    public nonce(v: NullableString): this {
        this._dom.nonce = v
            ? v
            : "";
        return this;
    }

    /** @inheritdoc */
    public get Part(): string[] {
        return !this._dom.hasAttribute("part") ? [] : (this._dom.getAttribute("part") || "").split(" ").map(e => e.trim()).filter(e => e.length > 0);
    }
    /** @inheritdoc */
    public set Part(v: string[]) {
        this.part(v);
    }

    /** @inheritdoc */
    public part(v: string[]): this {
        if (v.length === 0) {
            this._dom.removeAttribute("part");
        } else {
            this._dom.setAttribute("part", v.map(e => e.trim()).filter(e => e.length > 0).join(" "));
        }
        return this;
    }

    /** @inheritdoc */
    public get Popover(): PopoverAttrValues {
        return <PopoverAttrValues>this._dom.popover;
    }
    /** @inheritdoc */
    public set Popover(v: PopoverAttrValues) {
        (<PopoverAttrValues>this._dom.popover) = v;
    }

    /** @inheritdoc */
    public popover(v: PopoverAttrValues): this {
        (<PopoverAttrValues>this._dom.popover) = v;
        return this;
    }

    /** @inheritdoc */
    public get Resizable(): ResizableValues {
        return <ResizableValues>this._dom.style.resize || false;
    }
    /** @inheritdoc */
    public set Resizable(v: ResizableValues) {
        this.resizable(v);
    }

    /** @inheritdoc */
    public resizable(v: ResizableValues): this {
        v === false ? this._dom.style.removeProperty("resize") : this._dom.style.resize = v;
        return this;
    }

    /** @inheritdoc */
    public get Role(): NullableString {
        return this._dom.role;
    }
    /** @inheritdoc */
    public set Role(v: NullableString) {
        this.role(v);
    }

    /** @inheritdoc */
    public role(v: NullableString): this {
        this._dom.role = v;
        return this;
    }

    /** @inheritdoc */
    public get Slot(): NullableString {
        return !this._dom.hasAttribute("slot") ? null : this._dom.slot;
    }
    /** @inheritdoc */
    public set Slot(v: NullableString) {
        this.slot(v);
    }

    /** @inheritdoc */
    public slot(v: NullableString): this {
        v === null || v === "" ? this._dom.removeAttribute("slot") : this._dom.slot = v;
        return this;
    }

    /** @inheritdoc */
    public get Spellcheck(): boolean {
        return this._dom.spellcheck;
    }
    /** @inheritdoc */
    public set Spellcheck(v: boolean) {
        this.spellcheck(v);
    }

    /** @inheritdoc */
    public spellcheck(v: boolean): this {
        this._dom.spellcheck = v;
        return this;
    }

    /** @inheritdoc */
    public get TabIndex(): number {
        return this._dom.tabIndex;
    }
    /** @inheritdoc */
    public set TabIndex(v: NullableNumber) {
        this.tabIndex(v);
    }

    /** @inheritdoc */
    public tabIndex(v: NullableNumber): this {
        v === null ? this._dom.removeAttribute("tabindex") : this._dom.tabIndex = v;
        return this;
    }

    /** @inheritdoc */
    public get Title(): NullableString {
        return !this._dom.hasAttribute("title") ? null : this._dom.title;
    }
    /** @inheritdoc */
    public set Title(v: NullableString) {
        this.title(v);
    }

    /** @inheritdoc */
    public title(title: NullableString): this {
        title === null || title === "" ? this._dom.removeAttribute("title") : this._dom.title = title;
        return this;
    }

    /** @inheritdoc */
    public get Translate(): boolean {
        return this._dom.translate;
    }
    /** @inheritdoc */
    public set Translate(v: boolean) {
        this.translate(v);
    }

    /** @inheritdoc */
    public translate(v: boolean): this {
        v === false ? this._dom.removeAttribute("translate") : this._dom.translate = true;
        return this;
    }

    /** @inheritdoc */
    public get WritingSuggestions(): boolean {
        return this._dom.writingSuggestions === "true" || this._dom.writingSuggestions === "";
    }
    /** @inheritdoc */
    public set WritingSuggestions(v: boolean) {
        this.writingSuggestions(v);
    }

    /** @inheritdoc */
    public writingSuggestions(v: boolean): this {
        this._dom.writingSuggestions = v ? "true" : "false";
        return this;
    }
}

/** Symbol name for the function that notifies internally on document-connection/-disconnection. */
const Tooltip_SyncSubTree = Symbol("Tooltip_SyncSubTree");

/** Symbol property key for the DOM element that holds all tooltip elements/components. */
const Tooltip_Container = Symbol("Tooltip_Container");

/**
 * Abstract base implementation of all HTML element based components.
 * @see {@link IElementComponent}
 */
export abstract class AElementComponent<T extends (HTMLElementWithChildren | HTMLElementVoid), EventMap extends EventMapVoid = DefaultEventMap> extends ANodeComponent<T, EventMap> implements IElementComponent<T, EventMap> { // eslint-disable-line @typescript-eslint/no-unsafe-declaration-merging
    static {
        /** Mixin additional global DOM attributes */
        mixinDOMProperties(this, AGlobalDOMAttributes);
    }

    /** @see Instance property {@link AElementComponent.DefaultCSSClassName}. */
    public static get DefaultCSSClassName(): string {
        return (<Record<string, AnyType>>this)["__ccn__" + this.name] ?? ((<Record<string, AnyType>>this)["__ccn__" + this.name] = toKebabCase(this.name)); // eslint-disable-line @typescript-eslint/no-unsafe-return
    }

    /**
     * Default position used when neither the component nor its CSS specifies a tooltip position.
     * Changes apply the next time a tooltip opens.
     */
    public static DefaultTooltipPosition: TooltipPosition = TooltipPosition.DEFAULT;

    static #tooltipDelays = { Show: 500, Hide: 100 };// eslint-disable-line jsdoc/require-jsdoc
    /**
     * Get/set the current default delays in ms before a tooltip is displayed/hidden. `Show`/`Hide`
     * are set to `0` if assigned a negative value. The getter returns a copy, modifying it does
     * nothing. The initial default value for `Show` is `500`, for `Hide` it is `100`. The delays
     * are applied, if tooltips are set on a component instance.
     */
    public static get TooltipDelays(): { Show: number; Hide: number; } { // eslint-disable-line jsdoc/require-jsdoc
        return { ...this.#tooltipDelays };
    }
    /** @inheritdoc */
    public static set TooltipDelays(v: { Show?: number; Hide?: number; }) { // eslint-disable-line jsdoc/require-jsdoc
        v.Show !== undefined && (this.#tooltipDelays.Show = Math.max(v.Show, 0));
        v.Hide !== undefined && (this.#tooltipDelays.Hide = Math.max(v.Hide, 0));
    }

    /** The internal flag holding the disabled state of the element. */
    protected _disabled: boolean = false;
    /** The internal flag holding the parentDisabled state of the element. */
    protected _parentDisabled: boolean = false;
    /**
     * Internal flag indicating whether the element was explicitly set to be inert (by the global
     * DOM attribute from `GlobalDOMAttributes`).
     */
    protected _explicitInert: boolean = false;
    /** The current state of visibility. */
    protected _visible = true;
    /** The last state of `this._dom.style.display`. */
    protected prevStyleDisplay: string;
    /** The current state of hiddenness. */
    protected _hidden = false;
    /** The last state of `this._dom.style.visibility`. */
    protected prevStyleVisibility: string;
    /** Container for tooltip elements. */
    protected [Tooltip_Container]?: TooltipContainer;
    /** The initial preferred position of a tooltip. */
    protected _tooltipPosition: TooltipPosition = TooltipPosition.DEFAULT;
    /** @inheritdoc */
    public override readonly ComponentType: ComponentType = ComponentType.ELEMENT;

    /**
     * \
     * \
     * This implementation uses kebap case for the default CSS class name. The instance getter uses
     * the static getter by default which itself 'caches' the class name in a custom property
     * derived form the class name, so if a different naming convention should be used, the static
     * getter `DefaultCSSClassName` of `AElementComponent` has to be overridden, ideally in a way
     * that also caches the default name.
     * __Note:__ Bundlers that mangle class names can defeat the purpose of this code!
     * @example
     * ```javascript
     * Object.defineProperty(AElementComponent, "DefaultCSSClassName", {
     *   get() {
     *     return this["__ccn__" + this.name] ?? (this["__ccn__" + this.name] = this.name.toUpperCase());
     *   }
     * });
     * ```
     * @inheritdoc
     */
    public get DefaultCSSClassName(): string {
        return (<Record<string, AnyType>>this.constructor).DefaultCSSClassName; // eslint-disable-line @typescript-eslint/no-unsafe-return
    }

    /** @inheritdoc */
    public addClass(...classes: (string | null | undefined)[]): this {
        const clazzes = classes
            .filter(e => e !== null && e !== undefined)
            .map(e => e.trim())
            .filter(e => e !== "");
        clazzes.length > 0 && this._dom.classList.add(...clazzes);
        return this;
    }

    /** @inheritdoc */
    public removeClass(...classes: (string | null | undefined)[]): this {
        this._dom.classList.remove(
            ...classes
                .filter(e => e !== null && e !== undefined)
                .map(e => e.trim())
                .filter(e => e !== "")
        );
        this._dom.getAttribute("class")?.trim() === "" && this._dom.removeAttribute("class");
        return this;
    }

    /** @inheritdoc */
    public replaceClass(clazz: string | null | undefined, withClass: string | null | undefined): this {
        const c = clazz?.trim();
        const w = withClass?.trim();
        if (c && w) {
            this._dom.classList.replace(c, w);
        }
        return this;
    }

    /** @inheritdoc */
    public toggleClass(...classes: (string | null | undefined)[]): this {
        for (const clazz of classes.filter(e => e !== null && e !== undefined).map(e => e.trim()).filter(e => e !== "")) {
            this._dom.classList.toggle(clazz);
        }
        this._dom.getAttribute("class")?.trim() === "" && this._dom.removeAttribute("class");
        return this;
    }

    /** @inheritdoc */
    public hasClass(...classes: (string | null | undefined)[]): boolean {
        const clazzes = classes.filter(e => e !== null && e !== undefined).map(e => e.trim()).filter(e => e !== "");
        if (clazzes.length === 0) {
            return false;
        }
        for (const clazz of clazzes) {
            if (!this._dom.classList.contains(clazz)) {
                return false;
            }
        }
        return true;
    }

    /** @inheritdoc */
    public attrib(name: string, value: NullableString): this {
        value === null ? this._dom.removeAttribute(name) : this._dom.setAttribute(name, value);
        return this;
    }

    /** @inheritdoc */
    public attr(name: string): NullableString {
        return this._dom.getAttribute(name);
    }

    /** @inheritdoc */
    public attribN(name: string, value: NullableNumber): this {
        value === null ? this._dom.removeAttribute(name) : this._dom.setAttribute(name, value.toString());
        return this;
    }

    /** @inheritdoc */
    public attrN(name: string): NullableNumber {
        const value = this.attr(name);
        return value === null ? null : parseInt(value);
    }

    /** @inheritdoc */
    public attribB(name: string, value: NullableBoolean): this {
        value === true
            ? this._dom.setAttribute(name, "")
            : this._dom.removeAttribute(name);
        return this;
    }

    /** @inheritdoc */
    public attrB(name: string): NullableBoolean {
        const value = this.attr(name);
        return value === null ? null : (value === "" || value.toLowerCase() === "true" || value === "1");
    }

    /** @inheritdoc */
    public hasAttrib(name: string): boolean {
        return this._dom.hasAttribute(name);
    }

    /** @inheritdoc */
    public Data(name: string): NullableString {
        return this._dom.getAttribute("data-" + name.toLowerCase());
    }

    /** @inheritdoc */
    public data(name: string, value: NullableString) {
        value === null ? this._dom.removeAttribute("data-" + name.toLowerCase()) : this._dom.setAttribute("data-" + name.toLowerCase(), value);
        return this;
    }

    /** @inheritdoc */
    public get Dataset(): DOMStringMap {
        return this._dom.dataset;
    }

    /** @inheritdoc */
    public get Disabled(): boolean {
        return this._disabled;
    }
    /** @inheritdoc */
    public set Disabled(v: boolean) {
        this.disabled(v);
    }

    /** @inheritdoc */
    public disabled(disabled: boolean): this {
        if (disabled !== this._disabled) {
            this._disabled = disabled;
            if (this._disabled) {
                this.addClass("disabled");
                this._dom.ariaDisabled = "true";
            } else {
                this.removeClass("disabled");
                this._dom.removeAttribute("aria-disabled");
            }
            this.syncInert();
        }
        return this;
    }

    /**
     * Synchronizes the `inert` property of the DOM element based on the explicit `inert` state and
     * the current disabled state.
     */
    protected syncInert(): void {
        this._dom.inert = this._explicitInert || this._disabled;
    }

    /** @inheritdoc */
    public get ParentDisabled(): boolean {
        return this._parentDisabled;
    }

    /** @inheritdoc */
    public parentDisabled(disabled: boolean): this {
        if (disabled !== this._parentDisabled) {
            this._parentDisabled = disabled;
            /** @todo Make setting a class for `ParentDisabled` optional and/or configurable? */
            // return this._parentDisabled
            //     ? this.addClass("parent-disabled")
            //     : this.removeClass("parent-disabled");
        }
        return this;
    }

    /** @inheritdoc */
    public get Visible(): boolean {
        return this._visible;
    }
    /** @inheritdoc */
    public set Visible(v: boolean) {
        this.visible(v);
    }

    /** @inheritdoc */
    public visible(visible: boolean): this {
        if (visible !== this._visible) {
            this._visible = visible;
            if (this._visible) {
                this._dom.style.display = this.prevStyleDisplay;
                this._dom.removeAttribute("data-c-invisible");
                this._dom.removeAttribute("aria-hidden");
            } else {
                this.prevStyleDisplay = this._dom.style.display;
                this._dom.style.display = "none";
                // Setting `data-invisible` is unbearably slow in WebKit? Therefore it's prefixed
                // with `c-` (`c` for "component").
                this._dom.setAttribute("data-c-invisible", "");
                this._dom.setAttribute("aria-hidden", "true");
                this.hideTooltip();
                TooltipContainer.hideForOwners(this._dom, true);
            }
        }
        return this;
    }

    /** @inheritdoc */
    public get Hidden(): boolean {
        return this._hidden;
    }
    /** @inheritdoc */
    public set Hidden(v: boolean) {
        this.hidden(v);
    }

    /** @inheritdoc */
    public hidden(hidden: boolean): this {
        if (hidden !== this._hidden) {
            this._hidden = hidden;
            if (this._hidden) {
                this.prevStyleVisibility = this._dom.style.visibility;
                this._dom.style.visibility = "hidden";
                // Setting `data-hidden` shows no performance problems in WebKit but for consistency
                // it's also prefixed with `c-` (see `visible()`).
                this._dom.setAttribute("data-c-hidden", "");
                this._dom.setAttribute("aria-hidden", "true");
                TooltipContainer.hideForOwners(this._dom, true);
            } else {
                this._dom.style.visibility = this.prevStyleVisibility;
                this._dom.removeAttribute("data-c-hidden");
                this._dom.removeAttribute("aria-hidden");
            }
        }
        return this;
    }

    /** @inheritdoc */
    public get Tabbable(): boolean {
        return this._dom.tabIndex >= 0;
    }
    /** @inheritdoc */
    public set Tabbable(v: boolean) {
        this.tabbable(v);
    }

    /** @inheritdoc */
    public tabbable(tabbable: boolean): this {
        if (tabbable) {
            this._dom.tabIndex < 0 &&
                (HTMLTagsWithNativeTabbing.includes(this._dom.tagName)
                    ? this.attrib("tabindex", null)
                    : this._dom.tabIndex = 0);
        } else {
            HTMLTagsWithNativeTabbing.includes(this._dom.tagName)
                ? this._dom.tabIndex = -1
                : this.attrib("tabindex", null);
        }
        return this;
    }

    /** @inheritdoc */
    public get Style(): CSSStyleDeclaration {
        return this._dom.style;
    }

    /** @inheritdoc */
    public style(property: CSSPropertyNames | CSSStyleDeclarations, v?: NullableString, important?: boolean): this {
        if (typeof property === "string") {
            v
                ? this._dom.style.setProperty(toKebabCase(property), v, important ? "important" : undefined)
                : this._dom.style.removeProperty(toKebabCase(property));
            return this;
        }
        for (const prop in property) {
            const v = (property[prop as CSSPropertyNames] ?? "").trimEnd();
            if (v === "") {
                this._dom.style.removeProperty(toKebabCase(prop));
            } else {
                const important = v.endsWith("!");
                this._dom.style.setProperty(toKebabCase(prop), important ? v.slice(0, -1) : v, important ? "important" : undefined);
            }
        }
        return this;
    }

    /**
     * Recursively synchronize the current tooltip attachment throughout the known component
     * sub-tree. This also handles/includes the mixed-in `AChildren` implementation.
     * @param visited Components already processed during this notification.
     * @internal
     */
    public [Tooltip_SyncSubTree](visited = new Set<object>()): void {
        if (this.Disposed || visited.has(this)) {
            return;
        }
        visited.add(this);
        const container = this[Tooltip_Container];
        if (container) {
            container.sync();
            container[Tooltip_SyncSubTree](visited);
        }
        /** Children maintained by the `AChildren` mixin (if any). */
        const children = (this as unknown as { [IChildren_Children]?: INodeComponent<Node>[]; })[IChildren_Children]; // eslint-disable-line jsdoc/require-jsdoc
        for (const child of children ?? []) {
            if (child instanceof AElementComponent) {
                child[Tooltip_SyncSubTree](visited);
            }
        }
    }

    /**
     * Synchronize tooltip attachments after changing their connection to the DOM (`isConnected`)
     * without using the `mount` / `unmount` hooks. Components that insert or remove their own DOM
     * directly also must call `syncTooltipAttachments()` after doing so. Dialogs must also call it
     * after opening or closing their native dialog element.
     */
    protected syncTooltipAttachments(): void {
        this[Tooltip_SyncSubTree]();
    }

    /** @inheritdoc */
    public get TooltipPosition(): TooltipPosition {
        return this._tooltipPosition;
    }
    /** @inheritdoc */
    public set TooltipPosition(v: TooltipPosition) {
        this.tooltipPosition(v);
    }

    /** @inheritdoc */
    public tooltipPosition(v: TooltipPosition): this {
        if (v !== this._tooltipPosition) {
            this._tooltipPosition = v;
            this[Tooltip_Container]?.position(v);
        }
        return this;
    }

    /** @inheritdoc */
    public get Tooltip(): Phrases | undefined {
        return <Phrases>this[Tooltip_Container]?.Children;
    }
    /** @inheritdoc */
    public set Tooltip(tooltip: Phrase | Phrases | undefined) {
        Array.isArray(tooltip)
            ? this.tooltip(...tooltip)
            : tooltip === undefined
                ? this.tooltip()
                : this.tooltip(tooltip);
    }

    /** @inheritdoc */
    public tooltip(...tooltip: Phrases): this {
        if (tooltip.length === 0) {
            const container = this[Tooltip_Container];
            if (container) {
                const descriptions = new Set(this.attr("aria-describedby")?.split(/\s+/).filter(Boolean) ?? []);
                descriptions.delete(container.DOM.id);
                this.attrib("aria-describedby", descriptions.size > 0 ? [...descriptions].join(" ") : null);
                container.dispose();
                this[Tooltip_Container] = undefined;
            }
        } else {
            const container = this[Tooltip_Container] ??= new TooltipContainer(this._dom, this._tooltipPosition)
                .id(cid())
                .addClass("__tooltip__")
                .role("tooltip")
                .popover("hint");
            container
                .clear()
                .append(
                    ...tooltip.map(e => typeof e === "string" ? (e !== "" ? new Text(e) : undefined) : e)
                );
            const descriptions = new Set(this.attr("aria-describedby")?.split(/\s+/).filter(Boolean) ?? []);
            descriptions.add(container.DOM.id);
            this.attrib("aria-describedby", [...descriptions].join(" "));
            container.sync();
            container[Tooltip_SyncSubTree]();
        }
        return this;
    }

    /** @inheritdoc */
    public get TooltipShowing(): boolean {
        return (this[Tooltip_Container]?.DOM.matches(":popover-open") ?? false) && this.DOM.checkVisibility({ visibilityProperty: true }); // eslint-disable-line jsdoc/require-jsdoc
    }

    /** @inheritdoc */
    public get TooltipDelays(): { Show: number; Hide: number; } { // eslint-disable-line jsdoc/require-jsdoc
        return { ...(this[Tooltip_Container]?.Delays ?? AElementComponent.TooltipDelays) };
    }
    /** @inheritdoc */
    public set TooltipDelays(v: { Show?: number; Hide?: number; }) { // eslint-disable-line jsdoc/require-jsdoc
        this.tooltipDelays(v);
    }

    /** @inheritdoc */
    public tooltipDelays(v: { Show?: number; Hide?: number; }): this { // eslint-disable-line jsdoc/require-jsdoc
        this[Tooltip_Container]?.delays(v);
        return this;
    }

    /**
     * Returns the current internal tooltip container component or `undefined`, if there are no
     * tooltips set (i.e. `<instance>.Tooltip.length === 0`). This is supported only for a few use
     * cases like custom styling of individual tooltip containers, inspecting tooltip children,
     * removing children with `remove()` (if they have to be reused) or for designing custom
     * components. Using the container for other purposes is technically possible but not supported,
     * as this may lead to problems that have not been covered.
     * @returns The current internal tooltip container component (if any).
     */
    public get TooltipContainer(): Readonly<IElementWithChildrenComponent<HTMLElement>> | undefined {
        return this[Tooltip_Container];
    }

    /**
     * Provides access to the current internal tooltip container component or `undefined`, if there
     * are no tooltips set (i.e. `<instance>.Tooltip.length === 0`). This is supported only for a
     * few use cases: custom styling of individual tooltip containers and removing tooltip children
     * with `remove()` (if they absolutely have to be reused). Using the container for any other
     * purpose is technically possible but not supported, as this may lead to problems that have not
     * been covered.
     * @param cb A callback which gets passed the internal tooltip container, if any.
     * @returns This instance.
     */
    public tooltipContainer(cb: (container?: Readonly<IElementWithChildrenComponent<HTMLElement>>) => void): this {
        cb(this[Tooltip_Container]);
        return this;
    }

    /** @inheritdoc */
    public showTooltip(): this {
        this[Tooltip_Container]?.show();
        return this;
    }

    /** @inheritdoc */
    public hideTooltip(): this {
        this[Tooltip_Container]?.hide();
        return this;
    }

    /**
     * Close open tooltips whose owners are in the given DOM subtree.
     * @param root The root of the subtree to close tooltips in.
     */
    protected hideOpenTooltipsIn(root: HTMLElement): void {
        TooltipContainer.hideForOwners(root, false);
    }

    /** @inheritdoc */
    public focus(options?: FocusOptions): this {
        this.Disabled || this._dom.focus(options);
        return this;
    }

    /** @inheritdoc */
    public blur(): this {
        this.Disabled || this._dom.blur();
        return this;
    }

    /** @inheritdoc */
    public override onDidUnmount(): void {
        this._parentDisabled && this.parentDisabled(false);
        super.onDidUnmount();
        this[Tooltip_SyncSubTree]();
    }

    /** @inheritdoc */
    public override onBeforeMount(parent: IElementWithChildrenComponent<HTMLElementWithChildren>): void {
        super.onBeforeMount(parent);
        (parent.Disabled || parent.ParentDisabled) && this.parentDisabled(true);
    }

    /** @inheritdoc */
    public override onDidMount(parent: IElementWithChildrenComponent<HTMLElementWithChildren>): void {
        super.onDidMount(parent);
        this[Tooltip_SyncSubTree]();
    }

    /** @inheritdoc */
    public override dispose(): void {
        this.tooltip();
        super.dispose();
    }
}

// Augment class definition with the DOM attributes introduced by `mixinDOMAttributes()`.
export interface AElementComponent<T extends (HTMLElementWithChildren | HTMLElementVoid), EventMap extends EventMapVoid = DefaultEventMap> extends AGlobalDOMAttributes<T, EventMap> { } // eslint-disable-line jsdoc/require-jsdoc,@typescript-eslint/no-empty-object-type

/**
 * Abstract base implementation of a component, *that does not allow* adding child components.
 * @see {@link IElementVoidComponent}
 */
export abstract class AElementComponentVoid<T extends HTMLElementVoid, EventMap extends EventMapVoid = DefaultEventMap> extends AElementComponent<T, EventMap> implements IElementVoidComponent<T, EventMap> { }

/////////////////////////////
// #region AChildren
/**
 * Symbol property key for the array that holds all child components of `AChildren`.
 */
const IChildren_Children = Symbol("IChildren_Children");

/**
 * Symbol property key for the DOM element that contains all child DOM elements of `AChildren`.
 */
const IChildren_DOM = Symbol("IChildren_DOM");

/**
 * Abstract base implementation of the `IChildren` interface. The intended use of this class is to
 * be mixed into a target class that needs to implement/use `IChildren`. The target class _must_
 * call `setChildrenDOMTarget()` as soon as the DOM element that the mixin refers to is available!
 * Additionally the class interface _must_ be augmented with `AChildren<...>`!
 *
 * Instances of the classes from all the examples below expose all functions like `append()`,
 * `remove()` etc. from `IChildren`.
 * @example
 * ```typescript
 * // Simple container component that handles children.
 * export class Container extends AElementComponent<HTMLDivElement> {
 *   static {
 *     mixin(false, this, AChildren);
 *   }
 *
 *   constructor() {
 *     super();
 *     this._dom = document.createElement("div");
 *     // Without parameter `setChildrenDOMTarget()` uses `this._dom` as the DOM target for its
 *     // children by default.
 *     this.setChildrenDOMTarget();
 *   }
 *
 *   // Mandatory override if using the `AChildren` mixin!
 *   public override dispose(): void {
 *     // This calls `clearOwner()` (from within `AChildren` but only if it is implemented). For
 *     // this simple container there is nothing to clean up so it's not implemented.
 *     this.clear();
 *     super.dispose();
 *   }
 * }
 *
 * // Mix in the `IChildren` interface into the class definition.
 * export interface Container extends IChildrenMixin { }
 * ```
 * @example
 * ```typescript
 * // The container example from above could also be made generic with regard to its children:
 * export class Container<Child> extends AElementComponent<HTMLDivElement> {
 *   // Implementation same as above ...
 * }
 * export interface Container<Child extends INodeComponent<Node>> extends IChildrenMixin<Child> { }
 *
 * // Usage:
 * const pc = new Container<P>(); // Only allows `P` components as its children.
 * p.append(new Span("Hello world!")); // TS error 2345
 * const sc = new Container<Span>(); // Only allows `Span` components as its children.
 * sc.append(new P("Hello world!")); // TS error 2345
 * ```
 * @example
 * ```typescript
 * // Advanced container component with an 'opaque' inaccessible inner tree of components (a label
 * // and a container) that handles children. The children reside in the inner container.
 * export class LabeledContainer extends AElementComponent<HTMLDivElement> {
 *   static {
 *       mixin(false, this, AChildren);
 *   }
 *
 *   #label: Span;
 *   #container: HTMLDivElement;
 *
 *   constructor(label: string) {
 *     super();
 *     this._dom = document.createElement("div");
 *     this.#label = new Span(label);
 *     this.#container = document.createElement("div");
 *     // Set the the inner container as the DOM target for children, not `this._dom`.
 *     this.setChildrenDOMTarget(this.#container);
 *     this._dom.append(this.#label.DOM, this.#container);
 *   }
 *
 *   // Provide access to the label.
 *   public get Label(): Span {
 *     return this.#label;
 *   }
 *
 *   // Implement this function if using the `AChildren` mixin and there are things to clean up on
 *   // a call of `clear()` or when the component is disposed of.
 *   protected clearOwner(): void {
 *     // At this point the `AChildren` mixin has disposed of the child components mounted in
 *     // `this.container`.
 *     // Now dispose of the label and clear the DOM of this component.
 *     this.#label.dispose();
 *     this._dom.replaceChildren();
 *   }
 *
 *   // Mandatory override if using the `AChildren` mixin!
 *   public override dispose(): void {
 *     // This calls `clearOwner()` (from within `AChildren` but only if it is implemented).
 *     this.clear();
 *     super.dispose();
 *   }
 * }
 *
 * // Mix in the `IChildren` interface into the class definition.
 * export interface LabeledContainer extends IChildrenMixin { }
 * ```
 * @example
 * ```typescript
 * // `AChildren can be used with the class `AElementComponentWithInternalUI` as well. Although
 * // there is nothing wrong with the `LabeledContainer` example above this is the preferred way to
 * // build components with an inner tree of components/user interface.
 * export class LabeledContainer extends AElementComponentWithInternalUI<Div> {
 *   static {
 *     mixin(false, this, AChildren);
 *   }
 *
 *   #label: Span;
 *
 *   constructor(label: string) {
 *     super();
 *     this.initialize(undefined, label);
 *   }
 *
 *   // Provide access to the label.
 *   public get Label(): Span {
 *     return this.#label;
 *   }
 *
 *   // Show/hide the label by inserting/removing it.
 *   public showLabel(show: boolean) {
 *     show ? this.ui.insert(0, this.#label) : this.ui.remove(this.#label);
 *   }
 *
 *   // Override this function if using the `AChildren` mixin and there are things to clean up on
 *   // a call of `clear()` or when the component is disposed of.
 *   protected override clearOwner(): void {
 *     // At this point the `AChildren` mixin has disposed of the child components mounted in
 *     // `this.ui` (only those managed by `AChildren`, the label isn't part of it).
 *     // Now dispose of the label if it isn't mounted.
 *     this.ui.contains(this.#label) || this.#label.dispose();
 *     // When using `AElementComponentWithInternalUI`, `super.clearOwner()` must be called here!!
 *     super.clearOwner();
 *   }
 *
 *   protected override buildUI(label: string): this {
 *     this.ui = new Div().append(this.#label = new Span(label));
 *     this.setChildrenDOMTarget(this.ui.DOM);
 *     return this;
 *   }
 *
 *   // Overriding `dispose()` is only necessary if there are things besides to components to clean
 *   // up when the component is disposed of; rarely necessary.
 *   // public override dispose(): void {
 *   //     // Remove event listeners, destroy observers etc.
 *   //     super.dispose();
 *   // }
 * }
 * // Mix in the `IChildren` interface into the class definition (here again using generics but this
 * // time less strict with a default type).
 * export interface LabeledContainer<Child extends INodeComponent<Node> = INodeComponent<Node>> extends IChildrenMixin<Child> { }
 * ```
 */
export abstract class AChildren<T extends HTMLElementWithChildren, Child extends INodeComponent<Node>> extends ANodeComponent<T> implements IChildren<Child> {
    /** Contains the child components of this component. */
    [IChildren_Children]: Child[];
    /**
     * The DOM element which contains the DOM elements of the child components. Will/must be
     * assigned once by calling `setChildrenDOMTarget()`.
     */
    [IChildren_DOM]: HTMLElement;

    /**
     * Sets the DOM element on which `AChildren` operates. _Must_ be called by classes that use
     * `AChildren` as a mixin as soon as that DOM element is available.
     * @param domTarget The DOM element that `AChildren` operates on. By default this is `this._dom`
     * but it can be set to any other DOM element the component holds/controls.
     */
    public setChildrenDOMTarget(domTarget?: T): void {
        if (this[IChildren_DOM]) {
            throw new Error("IChildren: 'setChildrenDOMTarget()' can only be called once.");
        }
        this[IChildren_Children] = [];
        this[IChildren_DOM] = domTarget || this._dom;
    }

    /** @inheritdoc */
    public get Children(): Child[] {
        return this[IChildren_Children].slice();
    }

    /** @inheritdoc */
    public get ElementChildren(): IIsElementComponent[] {
        // @ts-expect-error ---
        return this[IChildren_Children].filter(
            child => child.ComponentType === ComponentType.ELEMENT_WITH_CHILDREN || child.ComponentType === ComponentType.ELEMENT
        ) as IIsElementComponent[];
    }

    /** @inheritdoc */
    public get First(): Child | undefined {
        return this[IChildren_Children][0];
    }

    /** @inheritdoc */
    public get Last(): Child | undefined {
        return this[IChildren_Children].at(-1);
    }

    /** @inheritdoc */
    public append(...children: (Child | undefined | null)[]): this {
        // Avoid multiple unnecessary `remove`/`onBeforeMount`/`onDidMount` operations.
        const uniques = new Set(children.filter(e => e ?? e)) as Set<Child>;
        if (uniques.size === 0) {
            return this;
        }
        /**
         * It's unknown where the given components are possibly mounted so first remove them. This
         * is done groupwise (with regard to the parents of the components).
         */
        const parents: Map<IElementWithChildrenComponent<HTMLElementWithChildren>, Child[]> = new Map();
        for (const component of uniques) {
            const parent = component.Parent;
            if (parent) {
                const group = parents.get(parent);
                if (group) {
                    group.push(component);
                } else {
                    parents.set(parent, [component]);
                }
            }
        }
        for (const entry of parents.entries()) {
            entry[0].remove(...entry[1]);
        }
        for (const component of uniques) {
            component.onBeforeMount(<IElementWithChildrenComponent<T>><unknown>this);
            this[IChildren_Children].push(component);
            this[IChildren_DOM].appendChild(component.DOM);
            component.onDidMount(<IElementWithChildrenComponent<T>><unknown>this);
        }
        return this;
    }

    /** @inheritdoc */
    public appendFragment(fragment: IFragment): this {
        if (fragment.Children.length === 0) {
            return this;
        }
        const { Fragment, Children } = fragment.release(); // eslint-disable-line jsdoc/require-jsdoc
        // Note: any component in a fragment has already been removed/unmounted from its parent (if
        // any), so there is no need to remove children from their parents here.
        for (const component of Children) {
            component.onBeforeMount(<IElementWithChildrenComponent<T>><unknown>this);
        }
        this[IChildren_Children].push(...Children as Child[]);
        this[IChildren_DOM].appendChild(Fragment);
        for (const component of Children) {
            component.onDidMount(<IElementWithChildrenComponent<T>><unknown>this);
        }
        return this;
    }

    /** @inheritdoc */
    public insert(at: number | Child, ...children: (Child | undefined | null)[]): this {
        // Avoid multiple unnecessary `remove`/`onBeforeMount`/`onDidMount` operations.
        const uniques = new Set(children.filter(e => e ?? e)) as Set<Child>;
        if (uniques.size === 0) {
            return this;
        }
        let insertBefore: Child;
        if (typeof at === "number") {
            if (at < 0) {
                insertBefore = this[IChildren_Children][0];
            } else if (at >= this[IChildren_Children].length) {
                return this.append(...uniques);
            } else {
                insertBefore = this[IChildren_Children][at];
            }
            if (uniques.has(insertBefore)) {
                throw new Error("IChildren: hierarchy error, component indexed by 'at' must not be an element of 'components'.");
            }
        } else {
            if (uniques.has(at)) {
                throw new Error("IChildren: hierarchy error, component given by 'at' must not be an element of 'components'.");
            }
            const atIndex = this[IChildren_Children].indexOf(at);
            if (atIndex < 0) {
                return this;
            }
            insertBefore = this[IChildren_Children][atIndex];
        }
        if (!insertBefore) {
            return this;
        }
        /**
         * It's unknown where the given components are possibly mounted so first remove them. This
         * is done groupwise (with regard to the parents of the components).
         */
        const parents: Map<IElementWithChildrenComponent<HTMLElementWithChildren>, Child[]> = new Map();
        for (const component of uniques) {
            const parent = component.Parent;
            if (parent) {
                const group = parents.get(parent);
                if (group) {
                    group.push(component);
                } else {
                    parents.set(parent, [component]);
                }
            }
        }
        for (const entry of parents.entries()) {
            entry[0].remove(...entry[1]);
        }
        let insertIndex = this[IChildren_Children].indexOf(insertBefore);
        for (const component of uniques) {
            component.onBeforeMount(<IElementWithChildrenComponent<T>><unknown>this);
            this[IChildren_Children].splice(insertIndex, 0, component);
            this[IChildren_DOM].insertBefore(component.DOM, insertBefore.DOM);
            component.onDidMount(<IElementWithChildrenComponent<T>><unknown>this);
            insertIndex++;
        }
        return this;
    }

    /** @inheritdoc */
    public insertFragment(at: number | Child, fragment: IFragment): this {
        if (fragment.Children.length === 0) {
            return this;
        }
        let index: number;
        if (typeof at === "number") {
            index = at < 0 ? 0 : at;
        } else {
            index = this[IChildren_Children].indexOf(at);
            if (index < 0) {
                return this;
            }
        }
        if (index >= this[IChildren_Children].length) {
            return this.appendFragment(fragment);
        }
        const { Fragment, Children } = fragment.release(); // eslint-disable-line jsdoc/require-jsdoc
        // Any component in a fragment has already been removed from its parent (if any), so there
        // is no need to remove children from their parents here.
        for (const component of Children) {
            component.onBeforeMount(<IElementWithChildrenComponent<T>><unknown>this);
        }
        const insertBefore = this[IChildren_Children][index];
        this[IChildren_Children].splice(index, 0, ...Children as Child[]);
        this[IChildren_DOM].insertBefore(Fragment, insertBefore.DOM);
        for (const component of Children) {
            component.onDidMount(<IElementWithChildrenComponent<T>><unknown>this);
        }
        return this;
    }

    /** @inheritdoc */
    public remove(...children: (Child | undefined | null)[]): this {
        if (children.length === 0) {
            // Allow children to inspect their parent tree before actually removing them from the DOM.
            for (const component of this[IChildren_Children]) {
                component.onBeforeUnmount();
            }
            while (this[IChildren_Children].length > 0) {
                const component = this[IChildren_Children].at(-1)!;
                this[IChildren_DOM].removeChild(component.DOM);
                this[IChildren_Children].pop();
                component.onDidUnmount();
            }
        } else {
            // Avoid multiple unnecessary `remove`/`onBeforeMount`/`onDidMount` operations.
            const uniques = new Set(children.filter(e => e ?? e)) as Set<Child>;
            // Allow children to inspect their parent tree before actually removing them from the DOM.
            for (const component of uniques) {
                if (component.isContainedIn(<IElementComponent<T>><unknown>this)) {
                    component.onBeforeUnmount();
                }
            }
            for (const component of uniques) {
                const index = this[IChildren_Children].indexOf(component);
                if (index !== -1) {
                    this[IChildren_Children].splice(index, 1);
                    this[IChildren_DOM].removeChild(component.DOM);
                    component.onDidUnmount();
                }
            }
        }
        return this;
    }

    /** @inheritdoc */
    public extract(to: INodeComponent<Node>[], ...children: (Child | undefined | null)[]): this {
        // Empty this component.
        if (children.length === 0) {
            // Allow children to inspect their parent tree before actually removing them from the DOM.
            for (const component of this[IChildren_Children]) {
                component.onBeforeUnmount();
            }
            let child = this[IChildren_Children].at(-1);
            while (child) {
                // Rather slow but if `child` inspects the children of its parent
                // (this component) in `onDidUnmount` the state is correct.
                to.push(this[IChildren_Children].pop()!);
                this[IChildren_DOM].removeChild(child.DOM);
                child.onDidUnmount();
                child = this[IChildren_Children].at(-1);
            }
            return this;
        }
        // Avoid multiple unnecessary `remove`/`onBeforeMount`/`onDidMount` operations.
        const uniques = new Set(children.filter(e => e ?? e)) as Set<Child>;
        // Regular extract of only some components.
        // Allow children to inspect their parent tree before actually removing them from the DOM.
        for (const component of uniques) {
            if (component.isContainedIn(<IElementComponent<T>><unknown>this)) {
                component.onBeforeUnmount();
            }
        }
        for (const component of uniques) {
            const index = this[IChildren_Children].indexOf(component);
            if (index !== -1) {
                to.push(this[IChildren_Children].splice(index, 1)[0]);
                this[IChildren_DOM].removeChild(component.DOM);
                component.onDidUnmount();
            }
        }
        return this;
    }

    /** @inheritdoc */
    public moveTo(target: IChildren, ...children: (Child | undefined | null)[]): this {
        if (target === this) {
            throw new Error("IChildren: 'moveTo()' isn't supported inside IChildren.");
        }
        const extracted: INodeComponent<Node>[] = [];
        this.extract(extracted, ...children);
        target.append(...extracted);
        return this;
    }

    /** @inheritdoc */
    public moveToAt(target: IChildren, at: number | Child, ...children: (Child | undefined | null)[]): this {
        if (target === this) {
            throw new Error("IChildren: 'moveToAt()' isn't supported inside IChildren.");
        }
        if (typeof at !== "number" && !target.Children.includes(at)) {
            throw new Error("IChildren: param 'at' for 'moveToAt()' isn't a child of 'target'.");
        }
        const extracted: INodeComponent<Node>[] = [];
        this.extract(extracted, ...children);
        target.insert(at, ...extracted);
        return this;
    }

    /**
     * `IChildren.clear()` requires that _all_ child components must be removed and disposed of.
     * Since the `AChildren` mixin has no knowledge of components outside the child collection, the
     * parent component itself must remove/dispose such components. Examples for implementing or
     * leaving out `clearOwner()` can be found in the examples section of the documentation of this
     * class.
     *
     * Note: the function is marked as `abstract` and at the same time optional to indicate that it
     * is not always mandatory to implement it. The TypeScript compiler allows this kind of
     * declaration but in practice non-abstract classes extending `AChildren` would need to
     * implement it.
     */
    protected abstract clearOwner?(): void;

    /** @inheritdoc */
    public clear(): this {
        for (const component of this[IChildren_Children]) {
            component.onBeforeUnmount();
        }
        while (this[IChildren_Children].length > 0) {
            const component = this[IChildren_Children].at(-1)!;
            this[IChildren_DOM].removeChild(component.DOM);
            this[IChildren_Children].pop();
            component.onDidUnmount();
            component.dispose();
        }
        // Also clear components possibly existing besides the children collection. The
        // implementation of `clearOwner()` is, however, optional, see there.
        this.clearOwner?.();
        return this;
    }
}

/** Interface is to be used for augmenting classes where the `AChildren` mixin has been applied. */
export interface IChildrenMixin<Child extends INodeComponent<Node> = INodeComponent<Node>> extends
    IChildren<Child>,
    Named<{ setChildrenDOMTarget: (target?: HTMLElement) => void; }> { } // eslint-disable-line jsdoc/require-jsdoc
// #endregion AChildren
/////////////////////////////

/**
 * Abstract base implementation of a component, *that does allow* adding child components.
 */
export abstract class AElementComponentWithChildren<T extends HTMLElementWithChildren, Child extends INodeComponent<Node> = INodeComponent<Node>, EventMap extends EventMapVoid = DefaultEventMap> extends AElementComponent<T, EventMap> implements IElementWithChildrenComponent<T, Child, EventMap> { // eslint-disable-line @typescript-eslint/no-unsafe-declaration-merging
    /** The active DOM target for child operations, initialized by the `AChildren` mixin. */
    declare [IChildren_DOM]: HTMLElement;

    /** Restores the previous DOM target and disposes of the viewport when one is attached. */
    #detachChildrenViewport?: () => void;

    static {
        /** Mixin the IChildren implementation (which has to target `this._dom`). */
        mixin(false, AElementComponentWithChildren, AChildren);
    }

    /** @inheritdoc */
    public override readonly ComponentType: ComponentType = ComponentType.ELEMENT_WITH_CHILDREN;

    /**
     * Add a DOM wrapper around this component's content and use an element inside it as the new
     * destination for child operations.
     *
     * The method inserts `root` into the current child DOM target and moves the nodes that were
     * already there, including text nodes, into `content` in order. The component keeps its child
     * list and remains the `Parent` of its child components. Using the component's `append()`,
     * `insert()` and `remove()` methods works as usual. `clear()` empties the content area and
     * leaves the wrapper in place.
     *
     * Calling the returned function moves the current content back to its previous DOM target and
     * removes the wrapper. This includes any children added while the wrapper was attached. Calling
     * the returned function again has no effect. Disposing of the component also removes the
     * wrapper and runs the cleanup callback.
     *
     * A component can have one attached viewport at a time. Its child DOM target must allow the
     * wrapper in its HTML content model. CSS selectors for direct children may need to be updated.
     *
     * Besides adding, for example, a scroll area, this can add a toolbar above existing content or
     * temporarily place the content in a clipped preview. The wrapper supplies the layout and
     * behavior for those uses.
     * @param root The wrapper's outer element. It must have no parent and belong to the same
     * document as the current child DOM target.
     * @param content An empty element inside `root` that will receive the child DOM nodes.
     * @param dispose Callback to release wrapper resources, such as listeners or observers. It runs
     * after the wrapper has been removed. Pass a no-op if no cleanup is needed.
     * @returns A function that restores the previous child DOM target and removes the wrapper.
     * @throws {Error} If the component is disposed, has no initialized child DOM target, already
     * has an attached viewport, or the supplied elements form an invalid wrapper.
     * @example
     * ```ts
     * import { ElementComponentWithChildren } from "@vanilla-ts/core";
     *
     * const panel = new ElementComponentWithChildren<HTMLDivElement>("div");
     * const original = new ElementComponentWithChildren<HTMLParagraphElement>("p")
     *     .text("This paragraph was already in the panel.");
     * panel.append(original);
     *
     * const wrapper = document.createElement("div");
     * wrapper.style.cssText = "border: 2px solid #2563eb; padding: 1rem; background: #eff6ff; color: #172554;";
     * const heading = document.createElement("h2");
     * heading.textContent = "Attached! Outer blue div with border and this heading were added by attachChildrenViewport().";
     * const content = document.createElement("div");
     * wrapper.append(heading, content);
     *
     * const add = document.createElement("button");
     * add.textContent = "Add paragraph";
     * add.onclick = () => {
     *     panel.append(new ElementComponentWithChildren<HTMLParagraphElement>("p")
     *         .text("This paragraph was added through panel.append()."));
     * };
     *
     * const toggle = document.createElement("button");
     * toggle.textContent = "Show preview frame";
     * document.body.append(toggle, " ", add, panel.DOM);
     *
     * let detach: (() => void) | undefined;
     * toggle.onclick = () => {
     *     if (detach) {
     *         detach(); // The frame disappears. All paragraphs stay in the panel.
     *         detach = undefined;
     *         toggle.textContent = "Show preview frame";
     *     } else {
     *         // Existing paragraphs move into the frame. New paragraphs appear there too.
     *         detach = panel.attachChildrenViewport(wrapper, content, () => {});
     *         toggle.textContent = "Remove preview frame";
     *     }
     * };
     * ```
     */
    public attachChildrenViewport(root: HTMLElement, content: HTMLElement, dispose: () => void): () => void {
        const previousTarget = this[IChildren_DOM];
        if (this.Disposed || !previousTarget || this.#detachChildrenViewport) {
            throw new Error("Cannot attach a viewport to this component.");
        }
        if (root.parentNode || root === content || !root.contains(content) || content.hasChildNodes()
            || root.ownerDocument !== previousTarget.ownerDocument || root.contains(previousTarget)) {
            throw new Error("A viewport must be detached and have an empty content element.");
        }

        const children = Array.from(previousTarget.childNodes);
        previousTarget.appendChild(root);
        this[IChildren_DOM] = content;

        const detach = () => { // eslint-disable-line jsdoc/require-jsdoc
            if (this.#detachChildrenViewport !== detach) {
                return;
            }
            this[IChildren_DOM] = previousTarget;
            for (const child of Array.from(content.childNodes)) {
                moveNode(previousTarget, child, root);
            }
            root.remove();
            this.#detachChildrenViewport = undefined;
            dispose();
        };

        this.#detachChildrenViewport = detach;
        for (const child of children) {
            moveNode(content, child, null);
        }
        return detach;
    }

    /**
     * The element for direct DOM operations on the component's content. While a viewport is
     * attached, this is its content element. Otherwise it is the component's own DOM element. For
     * adding or removing child components the regular `append()`, `insert()`, `remove()` etc.
     * functions should always be used!
     */
    protected get ChildrenContentDOM(): HTMLElement {
        return this.#detachChildrenViewport ? this[IChildren_DOM] : this._dom;
    }

    /** @inheritdoc */
    public override get Text(): NullableString {
        return this.ChildrenContentDOM.textContent;
    }
    /** @inheritdoc */
    public override set Text(value: NullableString) {
        this.text(value);
    }

    /**
     * By default, the overridden implementation of `text()` here prevents blindly 'destroying' the
     * content of this component. Instead it clears the component by using `clear()` (which disposes
     * of all children components!) before setting the new text content. In many cases the correct
     * way would be to use `remove()`, `extract()` etc., except disposing the children components is
     * explicitly desired.
     * @inheritdoc
     */
    public override text(text: NullableString): this {
        this.clear();
        this.ChildrenContentDOM.textContent = text;
        return this;
    }

    /** @inheritdoc */
    public override disabled(disabled: boolean): this {
        if (disabled !== this._disabled) {
            super.disabled(disabled);
            /**
             * Do not propagate the state further if a component up in the tree is still disabled,
             * so only set the 'Disabled' state of this component in isolation.
             */
            if (this._parentDisabled) {
                return this;
            }
            /** Propagate the new `Disabled` state to all children. */
            for (const child of this.Children) {
                if (child.ComponentType === ComponentType.ELEMENT_WITH_CHILDREN || child.ComponentType === ComponentType.ELEMENT) {
                    (<IIsElementComponent><unknown>child).parentDisabled(this._disabled);
                }
            }
        }
        return this;
    }

    /** @inheritdoc */
    public override parentDisabled(disabled: boolean): this {
        if (disabled !== this._parentDisabled) {
            super.parentDisabled(disabled);
            /**
             * If `Disabled` is `true`, the state `ParentDisabled` already has been propagated to all
             * children so they are ignored. This maintains the correct `Disabled`/`ParentDisabled`
             * state of sub-trees at any depth.
             */
            if (this._disabled) {
                return this;
            }
            /** Otherwise propagate the new `Disabled` state to all children. */
            for (const child of this.Children) {
                if (child.ComponentType === ComponentType.ELEMENT_WITH_CHILDREN || child.ComponentType === ComponentType.ELEMENT) {
                    (<IIsElementComponent><unknown>child).parentDisabled(this._parentDisabled);
                }
            }
        }
        return this;
    }

    /** @inheritdoc */
    public get Phrase(): never {
        throw new Error("'Phrase' is a writeonly property.");
    }
    /** @inheritdoc */
    public set Phrase(phrase: Phrase | Phrases | undefined) {
        Array.isArray(phrase)
            ? this.phrase(...phrase)
            : phrase === undefined
                ? this.phrase()
                : this.phrase(phrase);
    }

    /** @inheritdoc */
    public phrase(...phrase: Phrases): this {
        this.clear();
        phrase.length === 0 // eslint-disable-line @typescript-eslint/no-unused-expressions
            ? undefined
            : phrase.length === 1 && typeof phrase[0] === "string"
                ? this.ChildrenContentDOM.textContent = phrase[0]
                : this.append(...phrase.map(e => <Child><unknown>(typeof e === "string" ? new Text(e) : e)));
        return this;
    }

    /** @inheritdoc */
    public get Rephrase(): never {
        throw new Error("'Rephrase' is a writeonly property.");
    }
    /** @inheritdoc */
    public set Rephrase(phrase: Phrase | Phrases | undefined) {
        Array.isArray(phrase)
            ? this.phrase(...phrase)
            : phrase === undefined
                ? this.rephrase()
                : this.rephrase(phrase);
    }

    /** @inheritdoc */
    public rephrase(...phrase: Phrases): this {
        return this.remove().phrase(...phrase);
    }

    /**
     * Default implementation. For classes simply extending `AElementComponentWithChildren` there is
     * almost nothing to do except for removing DOM child nodes which have been left over (usually
     * pure text nodes form `Phrase/phrase()`).
     * @see {@link AChildren.clearOwner()}
     * @see {@link dispose()}
     */
    protected clearOwner(): void {
        this.ChildrenContentDOM.replaceChildren();
    }

    /**
     * \
     * \
     * __Note:__ `this.clear()` in the implementation below calls the `clear()` function of the
     * `AChildren` mixin which itself first disposes of all child components and then calls
     * `this.clearOwner()`. So `this.clearOwner()` is the right place to further clear things up in
     * this component instance.
     * @inheritdoc
     */
    public override dispose(): void {
        this.clear();
        this.#detachChildrenViewport?.();
        super.dispose();
    }
}

// Augment class definition with `IChildren/AChildren` (see `static`).
export interface AElementComponentWithChildren<T extends HTMLElementWithChildren, Child extends INodeComponent<Node> = INodeComponent<Node>> extends IChildrenMixin<Child> { } // eslint-disable-line jsdoc/require-jsdoc,@typescript-eslint/no-unused-vars,@typescript-eslint/no-empty-object-type

/**
 * Implementation of the container which is used internally by `AElementComponent` to host the
 * components/parts of a tooltip.
 */
class TooltipContainer extends AElementComponentWithChildren<HTMLDivElement> {
    /**
     * A shared tooltip DOM host for each document or enclosing dialog. This host does not own the
     * tooltips, it is only used as a container for the tooltips (also containers or components that
     * are typically based on a `div` element).
     */
    static readonly #hosts = new WeakMap<Document | HTMLDialogElement, HTMLDivElement>();
    /** Managed hosts, including detached hosts which are cached for reuse. */
    static readonly #hostElements = new WeakSet<Element>();
    /** Currently open tooltips, grouped by the document of their popover. */
    static readonly #openByDocument = new WeakMap<Document, Set<TooltipContainer>>();
    /** Tooltip positions that may be selected through CSS. */
    static readonly #positions = Object.values(TooltipPosition);
    /** Positions that explicitly center the tether on the owner. */
    static readonly #centeredPositions = TooltipContainer.#positions.filter(
        position => position.endsWith("-center")
    );
    #owner: HTMLElement;
    #position: TooltipPosition;
    #appliedPosition = TooltipPosition.DEFAULT;
    readonly #content: HTMLDivElement;
    #tooltipEvents = new AbortController();
    #windowEvents?: AbortController;
    #openSet?: Set<TooltipContainer>;
    #hideFnc = this.hide.bind(this);
    #tooltipHovered = false;
    #updateTimer?: ReturnType<typeof setTimeout>;
    #delays: { Show: number, Hide: number; }; // eslint-disable-line jsdoc/require-jsdoc
    #view: Window | null = null;

    /**
     * Create the content container.
     * @param owner The DOM element this tooltip refers to.
     * @param position The tooltip position requested by the owner component.
     * @param delays The delays in ms before a tooltip is displayed/hidden. Negative values for
     * `Show` and/or `Hide` are set to `0`. Default: `AElementComponent.TooltipDelays`.
     */
    constructor(owner: HTMLElement, position: TooltipPosition, delays = AElementComponent.TooltipDelays) {
        super();
        this._dom = owner.ownerDocument.createElement("div");
        this.#position = position;
        this.#applyPosition(position);
        this.#delays = { Show: Math.max(delays.Show, 0), Hide: Math.max(delays.Hide, 0) }; // eslint-disable-line jsdoc/require-jsdoc
        this.#content = owner.ownerDocument.createElement("div");
        this.#content.className = "__tooltip-content__";
        this._dom.appendChild(this.#content);
        this.setChildrenDOMTarget(this.#content);
        this.#owner = owner;
        const listenerOptions = { signal: this.#tooltipEvents.signal }; // eslint-disable-line jsdoc/require-jsdoc
        for (const type of ["pointerenter", "pointerleave", "pointercancel"] as const) {
            this.#owner.addEventListener(type, this.#onOwnerPointer, listenerOptions);
            this.DOM.addEventListener(type, this.#onTooltipPointer, listenerOptions);
        }
        this.DOM.addEventListener("beforetoggle", this.#onBeforeToggle, listenerOptions);
    }

    /**
     * Close open tooltips whose owners are in the given DOM subtree.
     * @param root The root of the affected subtree.
     * @param onlyInvisible Whether to close tooltips only if their owners are invisible.
     */
    public static hideForOwners(root: HTMLElement, onlyInvisible: boolean): void {
        const openTooltips = this.#openByDocument.get(root.ownerDocument);
        if (!openTooltips) {
            return;
        }
        for (const tooltip of openTooltips) {
            if (root.contains(tooltip.#owner) && (!onlyInvisible || !tooltip.#owner.checkVisibility({ visibilityProperty: true }))) { // eslint-disable-line jsdoc/require-jsdoc
                tooltip.hide();
            }
        }
    }

    /**
     * Get/set the delays in ms before a tooltip is displayed/hidden. `Show`/`Hide` are set to `0`
     * if assigned a negative value.
     */
    public get Delays(): { Show: number; Hide: number; } { // eslint-disable-line jsdoc/require-jsdoc
        return { ...this.#delays };
    }
    /** @inheritdoc */
    public set Delays(v: { Show?: number; Hide?: number; }) { // eslint-disable-line jsdoc/require-jsdoc
        this.delays(v);
    }

    /**
     * Set the delays in ms before a tooltip is displayed/hidden. `Show`/`Hide` are set to `0` if
     * assigned a negative value.
     * @param v An object with the delays for displaying/hiding tooltips.
     * @param v.Show The delays in ms before a tooltip is displayed (optional).
     * @param v.Hide The delays in ms before a tooltip is hidden (optional).
     * @returns This instance.
     */
    public delays(v: { Show?: number; Hide?: number; }): this { // eslint-disable-line jsdoc/require-jsdoc
        v.Show !== undefined && (this.#delays.Show = Math.max(v.Show, 0));
        v.Hide !== undefined && (this.#delays.Hide = Math.max(v.Hide, 0));
        return this;
    }

    /**
     * Update the requested tooltip position, including while the tooltip is open.
     * @param position The position requested by the owner component.
     */
    public position(position: TooltipPosition): void {
        this.#position = position;
        if (position === TooltipPosition.DEFAULT && this.DOM.matches(":popover-open")) {
            const style = this.#owner.ownerDocument.defaultView?.getComputedStyle(this.#owner);
            this.#applyPosition(this.#resolvePosition(style));
        } else {
            this.#applyPosition(position);
        }
        this.syncTether();
    }

    /** Show the tooltip. */
    public show(): void {
        const dom = this.DOM;
        try {
            if (dom.isConnected && this.#owner.ownerDocument.hasFocus() && !dom.matches(":popover-open") && this.#owner.checkVisibility({ visibilityProperty: true })) { // eslint-disable-line jsdoc/require-jsdoc
                const style = dom.ownerDocument.defaultView?.getComputedStyle(this.#owner);
                // The shared host can have a different direction than the owner.
                dom.dir = style?.direction ?? "";
                this.#applyPosition(this.#resolvePosition(style));
                const tetherScope = this.#owner.closest(".tt-tether, .tt-no-tether");
                const tetherEnabled = tetherScope
                    ? !tetherScope.classList.contains("tt-no-tether")
                    : style?.getPropertyValue("--tooltip-tether-enabled").trim() === "1";
                dom.classList.toggle("tt-tether", tetherEnabled);
                dom.showPopover({ source: this.#owner }); // eslint-disable-line jsdoc/require-jsdoc
            }
        } finally {
            if (dom.matches(":popover-open")) {
                this.#registerOpen();
                this.syncTether();
                this.#startWatchingWindow();
                const dialog = dom.closest("dialog");
                const signal = this.#windowEvents?.signal;
                if (signal) {
                    dom.ownerDocument.addEventListener("scroll", this.#onScroll, { capture: true, passive: true, signal }); // eslint-disable-line jsdoc/require-jsdoc
                    if (dialog?.open) {
                        dialog.addEventListener("keydown", this.#onKeyDown, { capture: true, signal }); // eslint-disable-line jsdoc/require-jsdoc
                    }
                }
            } else if (this.#updateTimer === undefined) {
                this.#stopWatchingWindow();
            }
        }
    };

    /** Hide the tooltip. */
    public hide(): void {
        clearTimeout(this.#updateTimer);
        this.#updateTimer = undefined;
        this.#stopWatchingWindow();
        if (this.DOM.matches(":popover-open")) {
            this.DOM.hidePopover();
        }
    };

    /**
     * Called by `AElementComponent` on various occasions (e.g. events triggered by `IChildren`).
     * Depending on the new state the tooltip must be closed.
     */
    public sync(): void {
        const previousHost = this.DOM.parentNode;
        const wasConnected = this.DOM.isConnected;
        this.#syncAttachment();
        const connected = this.DOM.isConnected;
        const view = this.#owner.ownerDocument.defaultView;
        if (!this.DOM.isConnected || this.DOM.parentNode !== previousHost || view !== this.#view) {
            clearTimeout(this.#updateTimer);
            this.#updateTimer = undefined;
            this.#tooltipHovered = false;
            this.#stopWatchingWindow();
        }
        this.#view = view;
        if (!wasConnected && connected && this.#owner.matches(":hover")) {
            this.#tooltipHovered = true;
            this.#update(this.#delays.Show);
        }
        this.syncTether();
    }

    /**
     * Position the tether (if any) using the rendered geometry after CSS has applied its fallbacks.
     */
    public syncTether(): void {
        const tooltip = this.DOM;
        if (!tooltip.classList.contains("tt-tether") || !tooltip.matches(":popover-open")) {
            return;
        }
        const ownerBox = this.#owner.getBoundingClientRect();
        const tooltipBox = tooltip.getBoundingClientRect();
        const sharesWidth = ownerBox.left < tooltipBox.right && tooltipBox.left < ownerBox.right;
        const sharesHeight = ownerBox.top < tooltipBox.bottom && tooltipBox.top < ownerBox.bottom;
        let side: "top" | "bottom" | "left" | "right" | undefined;
        if (sharesWidth && tooltipBox.top >= ownerBox.bottom) {
            side = "top";
        } else if (sharesWidth && tooltipBox.bottom <= ownerBox.top) {
            side = "bottom";
        } else if (sharesHeight && tooltipBox.left >= ownerBox.right) {
            side = "left";
        } else if (sharesHeight && tooltipBox.right <= ownerBox.left) {
            side = "right";
        }
        if (!side) {
            delete tooltip.dataset.tetherSide;
            return;
        }
        const horizontal = side === "top" || side === "bottom";
        const ownerStart = horizontal ? ownerBox.left : ownerBox.top;
        const ownerEnd = horizontal ? ownerBox.right : ownerBox.bottom;
        const tooltipStart = horizontal ? tooltipBox.left : tooltipBox.top;
        const tooltipEnd = horizontal ? tooltipBox.right : tooltipBox.bottom;
        let target = (ownerStart + ownerEnd) / 2;
        if (!TooltipContainer.#centeredPositions.some(position => tooltip.classList.contains(position))) {
            // The default is bottom-start. Use the shared edge for it and other non-centered positions.
            target = (Math.max(ownerStart, tooltipStart) + Math.min(ownerEnd, tooltipEnd)) / 2;
        }
        // Absolute insets start at the padding box; center the tether on the outer border edge.
        const style = tooltip.ownerDocument.defaultView?.getComputedStyle(tooltip);
        const borderStart = parseFloat((horizontal ? style?.borderLeftWidth : style?.borderTopWidth) ?? "0");
        tooltip.dataset.tetherSide = side;
        tooltip.style.setProperty("--_tooltip-tether-offset", `${target - tooltipStart - borderStart}px`);
        tooltip.style.setProperty("--_tooltip-tether-edge", style?.getPropertyValue(`border-${side}-width`) || "0px");
    }

    /**
     * Resolve the preferred position from the component, its CSS and the static default.
     * @param style The computed style of the tooltip owner.
     * @returns The position to apply.
     */
    #resolvePosition(style?: CSSStyleDeclaration): TooltipPosition {
        if (this.#position !== TooltipPosition.DEFAULT) {
            return this.#position;
        }
        const css = (style?.getPropertyValue("--tooltip-default-position") ?? "").trim().replace(/^(["'])(.*)\1$/u, "$2");
        const cssPosition = TooltipContainer.#positions.find(position => position !== TooltipPosition.DEFAULT && position === css);
        return cssPosition ?? AElementComponent.DefaultTooltipPosition;
    }

    /**
     * Replace the currently applied position class.
     * @param position The resolved tooltip position.
     */
    #applyPosition(position: TooltipPosition): void {
        if (position !== this.#appliedPosition) {
            this.removeClass(this.#appliedPosition).addClass(position);
            this.#appliedPosition = position;
        }
    }

    /** Register this tooltip after the popover has opened. */
    #registerOpen(): void {
        const doc = this.DOM.ownerDocument;
        let open = TooltipContainer.#openByDocument.get(doc);
        if (!open) {
            open = new Set();
            TooltipContainer.#openByDocument.set(doc, open);
        }
        open.add(this);
        this.#openSet = open;
    }

    /** Unregister this tooltip when it closes or is disposed of. */
    #unregisterOpen(): void {
        this.#openSet?.delete(this);
        this.#openSet = undefined;
    }

    /**
     * Detaches a tooltip (DOM node only) without disposing its content. Its host is also removed,
     * if it no longer contains other tooltips.
     */
    #detach(): void {
        const tooltip = this.DOM;
        const host = tooltip.parentElement;
        tooltip.matches(":popover-open") && tooltip.hidePopover();
        tooltip.remove();
        if (host && TooltipContainer.#hostElements.has(host) && !host.hasChildNodes()) {
            host.remove();
        }
    }

    /**
     * Attaches a tooltip (container) to its owner's document, or detaches it without disposing its
     * content. Hosts are kept separate from the components child collection. Dialogs keep their own
     * tooltips inside the (modal) dialog's non-inert subtree.
     */
    #syncAttachment(): void {
        const owner = this.#owner;
        const tooltip = this.DOM;
        const doc = owner.ownerDocument;
        const dialog = owner.closest("dialog");
        const target = dialog ?? doc.body;
        if (!owner.isConnected || !target || (dialog && !dialog.open)) {
            this.#detach();
            return;
        }
        const scope = dialog ?? doc;
        let host = TooltipContainer.#hosts.get(scope);
        if (!host) {
            host = doc.createElement("div");
            host.id = dialog ? "__TOOLTIPS__" + cid() : "__TOOLTIPS__";
            host.style.display = "contents";
            TooltipContainer.#hosts.set(scope, host);
            TooltipContainer.#hostElements.add(host);
        }
        if (tooltip.parentNode !== host) {
            this.#detach();
            host.appendChild(tooltip);
        }
        if (host.parentNode !== target) {
            target.appendChild(host);
        }
    }

    /**
     * Shows/hides the tooltip after a timeout.
     * @param timeOut The timeout in ms for the update timer.
     */
    #update(timeOut: number): void {
        clearTimeout(this.#updateTimer);
        if (this.#tooltipHovered && this.DOM.isConnected) {
            this.#startWatchingWindow();
        } else if (!this.DOM.matches(":popover-open")) {
            this.#stopWatchingWindow();
        }
        this.#updateTimer = setTimeout(() => {
            this.#updateTimer = undefined;
            if (!this.#tooltipHovered) {
                this.hide();
            } else if (this.#owner.matches(":hover")) {
                this.show();
            } else if (!this.DOM.matches(":popover-open")) {
                this.#stopWatchingWindow();
            }
        }, timeOut);
    }

    /** Install global listeners which handle tooltip display on various window events. */
    #startWatchingWindow(): void {
        if (this.#windowEvents || !this.#view) {
            return;
        }
        this.#windowEvents = new AbortController();
        const options = { signal: this.#windowEvents.signal }; // eslint-disable-line jsdoc/require-jsdoc
        this.#view.addEventListener("blur", this.#hideFnc, options);
        this.#view.addEventListener("resize", this.#hideFnc, options);
        this.#view?.addEventListener("focus", () => {
            this.#tooltipHovered = this.#owner.matches(":hover");
            this.#update(this.#delays.Show);
        }, options);
    }

    /** Release all window listeners and reset the tether state. */
    #stopWatchingWindow(): void {
        this.#windowEvents?.abort();
        this.#windowEvents = undefined;
        delete this.DOM.dataset.tetherSide;
    }

    /**
     * Handle the pointer enter event on the tooltip owner.
     * @param event The pointer event.
     */
    #onOwnerPointer = (event: PointerEvent): void => {
        if (event.pointerType !== "touch") {
            if (event.type === "pointerleave" && !this.#owner.checkVisibility({ visibilityProperty: true })) { // eslint-disable-line jsdoc/require-jsdoc
                this.hide();
                return;
            }
            this.#tooltipHovered = event.type === "pointerenter";
            this.#update(this.#tooltipHovered ? this.#delays.Show : this.#delays.Hide);
        }
    };

    /**
     * Handle the pointer event on the tooltip itself. Hovering over the tooltip will prevent
     * closing it.
     * @param event The tooltip pointer event.
     */
    #onTooltipPointer = (event: PointerEvent): void => {
        if (event.pointerType !== "touch") {
            this.#tooltipHovered = event.type === "pointerenter";
            this.#update(this.#tooltipHovered ? this.#delays.Show : this.#delays.Hide);
        }
    };

    /**
     * Closes an open tooltip on pressing `Escape`. This is done before a surrounding dialog (if
     * any) handles the `Escape` key.
     * @param event The keyboard event.
     */
    #onKeyDown = (event: KeyboardEvent): void => {
        if (event.key !== "Escape" || !this.DOM.matches(":popover-open")) {
            return;
        }
        event.preventDefault();
        event.stopImmediatePropagation();
        this.hide();
    };

    /**
     * Close the tooltip when the anchor's scroll context moves.
     * @param event The scroll event.
     */
    #onScroll = (event: Event): void => {
        const target = event.target as Node | null;
        if (target?.contains(this.#owner)) {
            this.hide();
        }
    };

    /**
     * Observe native tooltip state changes, this includes pressing `Esc` and clicking outside the
     * tooltip.
     * @param event The popover state change.
     */
    #onBeforeToggle = (event: ToggleEvent): void => {
        if (event.target !== this.DOM) {
            return;
        }
        clearTimeout(this.#updateTimer);
        this.#updateTimer = undefined;
        if (event.newState === "closed") {
            this.#unregisterOpen();
            this.#tooltipHovered = false;
            this.#stopWatchingWindow();
        }
    };

    /** @inheritdoc */
    protected override clearOwner(): void {
        this.#content.replaceChildren();
    }

    /** @inheritdoc */
    public override dispose(): void {
        this.#detach();
        this.#unregisterOpen();
        clearTimeout(this.#updateTimer);
        this.#stopWatchingWindow();
        this.#tooltipEvents.abort();
        super.dispose();
    }
}

/**
 * Abstract base class for creating components that manage their own component tree/user interface
 * without exposing inner components as children of the component. For example, if a component is
 * needed that displays personal data such as first name, last name and date of birth, it may seem
 * simple to just extend the class `Div` (from `@vanilla-ts/dom`) and add a few paragraph components
 * for the data to be displayed.\
 * While this is perfectly fine from a technical point of view, the resulting component makes all
 * its children visible to the outside world, since `Div` implements the `IChildren` interface,
 * which makes it very difficult to 'protect' the children from unwanted access. This could be
 * solved by overriding most or all of the `IChildren` functions, but the result would be a
 * component that 'looks' like a `Div` component but has a completely different and probably
 * unexpected behavior for consumers.\
 * However, if the component should expose the functionality of `IChildren` to make it look like
 * a component of type `AElementComponentWithChildren` an implementation of `AChildren` that works
 * on an inner component this can easily be mixed in, see, for example, the implementation of
 * `LabeledContainer` in `@vanilla-ts/components` or the documentation of `AChildren`.\
 * For components with their own 'opaque' user interface like the one described above,
 * `AElementComponentWithInternalUI` is preferable as the base class. It allows to build an inner
 * user interface that isn't accessible from outside the component. Another advantage of using
 * `AElementComponentWithInternalUI` is that extending classes (usually) do not have to worry about
 * releasing the inner components, as `AElementComponentWithInternalUI` already contains a suitable
 * implementation of `dispose()` for this purpose. It can also be specified whether the inner
 * container with its tree should be attached to the outer component tree or not.
 *
 * The following example is a simple stepper component (together with an appropriate factory) with
 * sub-components that are not accessible from outside.
 * @example
 * ```typescript
 * export class Stepper extends AElementComponentWithInternalUI<Div> {
 *   #val: Span;
 *
 *   constructor(private start: number = 0) {
 *     super();
 *     // Never call `this.buildUI()` yourself since this is done by `initialize()` (which _must_
 *     // be called)!
 *     this.initialize();
 *   }
 *
 *   protected override buildUI(): this {
 *     this.ui = new Div().append(
 *       new Button("+").on("click", () => this.step(1)),
 *       this.#val = new Span(this.start.toString()),
 *       new Button("-").on("click", () => this.step(-1)),
 *     );
 *     return this;
 *   }
 *
 *   public get Value(): number {
 *     return this.start;
 *   }
 *
 *   public step(amount: number): void {
 *     this.#val.text((this.start += amount).toString());
 *   }
 * }
 *
 * export class StepperFactory<T> extends ComponentFactory<Stepper> {
 *   public stepper(start: number = 0, data?: T): Stepper {
 *     return this.setupComponent(new Stepper(start), data);
 *   }
 * }
 * ```
 */
export abstract class AElementComponentWithInternalUI<UI extends (IElementComponent<HTMLElement> & IChildren), EventMap extends EventMapVoid = DefaultEventMap> extends AElementComponent<UI["DOM"], EventMap> {
    /** The container which constitutes the component tree/user interface of the component. */
    protected ui: UI;
    #mountUI: boolean;
    #initialized = false;
    #disposing: boolean = false;

    /**
     * @inheritdoc
     * @internal
     */
    public override[Tooltip_SyncSubTree](visited = new Set<object>()): void {
        if (this.Disposed || visited.has(this)) {
            return;
        }
        super[Tooltip_SyncSubTree](visited);
        if (this.ui instanceof AElementComponent) {
            this.ui[Tooltip_SyncSubTree](visited);
        }
    }

    /** @inheritdoc */
    public override text(_text: NullableString): this {
        throw new Error("'text()' can't be used on 'AElementComponentWithInternalUI'.");
    }

    /** @inheritdoc */
    public override disabled(disabled: boolean): this {
        if (disabled !== this._disabled) {
            super.disabled(disabled);
            /**
             * Do not propagate the state further if a component up in the tree is still disabled,
             * so only set the 'Disabled' state of this component in isolation.
             */
            if (this._parentDisabled) {
                return this;
            }
            /** Propagate the new `Disabled` state to all children of `this.ui`. */
            for (const child of this.ui.Children) {
                if (child.ComponentType === ComponentType.ELEMENT_WITH_CHILDREN || child.ComponentType === ComponentType.ELEMENT) {
                    (<IIsElementComponent>child).parentDisabled(this._disabled);
                }
            }
            /**
             * Additionally, if this component has an `AChildren` mixin also propagate the new
             * `Disabled` state to all children of the mixin. In such cases `this.ui` (or another
             * component) holds the _DOM elements_ of the children but the children _components_
             * themselves are held/managed by `AChildren` separately.
             */
            if (Object.hasOwn(this, IChildren_DOM)) {
                for (const child of (<IChildren><unknown>this).Children) {
                    if (child.ComponentType === ComponentType.ELEMENT_WITH_CHILDREN || child.ComponentType === ComponentType.ELEMENT) {
                        (<IIsElementComponent>child).parentDisabled(this._disabled);
                    }
                }
            }
        }
        return this;
    }

    /** @inheritdoc */
    public override parentDisabled(disabled: boolean): this {
        if (disabled !== this._parentDisabled) {
            super.parentDisabled(disabled);
            /**
             * If `Disabled` is `true`, the state `ParentDisabled` already has been propagated to
             * all children so they are ignored. This maintains the correct `Disabled`/
             * `ParentDisabled` state of sub-trees at any depth.
             */
            if (this._disabled) {
                return this;
            }
            /** Otherwise propagate the new `Disabled` state to all children of `this.ui`. */
            for (const child of this.ui.Children) {
                if (child.ComponentType === ComponentType.ELEMENT_WITH_CHILDREN || child.ComponentType === ComponentType.ELEMENT) {
                    (<IIsElementComponent>child).parentDisabled(this._parentDisabled);
                }
            }
            /**
             * Additionally, if this component has an `AChildren` mixin also propagate the new
             * `Disabled` state to all children of the mixin. In such cases `this.ui` (or another
             * component) holds the _DOM elements_ of the children but the children _components_
             * themselves are held/managed by `AChildren` separately.
             */
            if (Object.hasOwn(this, IChildren_DOM)) {
                for (const child of (<IChildren><unknown>this).Children) {
                    if (child.ComponentType === ComponentType.ELEMENT_WITH_CHILDREN || child.ComponentType === ComponentType.ELEMENT) {
                        (<IIsElementComponent>child).parentDisabled(this._parentDisabled);
                    }
                }
            }
        }
        return this;
    }

    /** @inheritdoc */
    public override focus(options?: FocusOptions): this {
        this.Disabled || this.ui.DOM.focus(options);
        return this;
    }

    /** @inheritdoc */
    public override blur(): this {
        this.Disabled || this.ui.DOM.blur();
        return this;
    }

    /**
     * Builds the internal component tree/user interface of the component. Has to be implemented
     * by classes that extend `AElementComponentWithInternalUI`. Will automatically be called by
     * `initialize()` and _must never_ be called directly in derived classes.
     * @param args An array of arguments which will be passed by `initialize()` to `buildUI()`.
     * @returns This instance.
     */
    protected abstract buildUI(...args: AnyType[]): this;

    /**
     * _Must_ be called by derived classes, preferably as the last operation in the constructor.
     * This automatically calls `buildUI()` in derived classes (which _must never_ be called
     * directly there).
     * @param mountUI If `true`, this instance is set as the parent component of the UI container
     * (`ui`). This allows children of `ui` to traverse out of the component tree of this compoenent
     * with subsequent `.Parent` calls. If `false`, a chain of `.Parent` calls will end up with
     * `undefined` at `this.ui.Parent` which isolates all inner components from the component tree
     * existing outside this component.\
     * Default: `true`.
     * @param args An array of arguments passed to the function `buildUI()` so that if implementing
     * components call `initialize(undefined, true, "foo", 42)` in their constructor `buildUI()`
     * will be called with `buildUI(true, "foo", 42)`.
     * @returns This instance.
     */
    protected initialize(mountUI: boolean = true, ...args: Parameters<typeof this.buildUI>): this {
        if (this.#initialized) {
            throw new Error("'initialize()' can only be called once.");
        }
        this.#initialized = true;
        this.#mountUI = mountUI;
        this.buildUI(...args); // eslint-disable-line @typescript-eslint/no-unsafe-argument
        if (this.#mountUI) {
            this.ui.onBeforeMount(<IElementWithChildrenComponent<HTMLElement>><unknown>this);
            this._dom = this.ui.DOM;
            this.ui.onDidMount(<IElementWithChildrenComponent<HTMLElement>><unknown>this);
        } else {
            this._dom = this.ui.DOM;
        }
        return this.initialized();
    }

    /**
     * This function is called after `initialize()` and `buildUI()` have been called. At this point
     * the basic internal structure and the tree of the component are completely set up and mounted
     * (from the perspective of `AElementComponentWithInternalUI`). The default implementation here
     * does nothing, it can be overridden in derived classes to perform additional operations.
     * @returns This instance.
     */
    protected initialized(): this {
        return this;
    }

    /** @inheritdoc */
    public override onDidUnmount(): void {
        this._parentDisabled && this.parentDisabled(false);
        super.onDidUnmount();
    }

    /** @inheritdoc */
    public override onBeforeMount(parent: IElementWithChildrenComponent<HTMLElementWithChildren>): void {
        super.onBeforeMount(parent);
        (parent.Disabled || parent.ParentDisabled) && this.parentDisabled(true);
    }

    /**
     * @see {@link clear()}
     * @see {@link AChildren.clearOwner()}
     */
    protected clearOwner(): void {
        if (!this.#initialized) {
            throw new Error("'clear()'/'clearOwner()' can only be called once after 'initialize()'.");
        }
        this.#disposing || this.ui.clear();
    }

    /**
     * Removes _all_ child components from the internal component tree/user interface of this
     * component. The child components are also disposed of.\
     * __Very important note:__ This implementation of `clear()` will be _replaced_ if `AChildren`
     * is used as a mxin for classes inheriting from `AElementComponentWithInternalUI`, so the code
     * here only calls `this.clearOwner()` for clearing the inner tree (`this.ui`). The `clear()`
     * function of `AChildren` itself also always calls `this.clearOwner()`, so the intended
     * behavior is maintained. So `clear()` must never be overridden in classes that inherit from
     * `AElementComponentWithInternalUI` _and_ that use `AChildren`! Instead override and implement
     * `clearOwner()` if needed in such cases!!
     * @see {@link IChildren.clear()}
     * @see {@link AChildren.clearOwner()}
     * @returns This instance.
     */
    public clear(): this {
        this.clearOwner();
        return this;
    }

    /** @inheritdoc */
    public override dispose(): void {
        this.#disposing = true;
        try {
            this.clear();
            if (this.#mountUI) {
                this.ui.onBeforeUnmount();
                this.ui.onDidUnmount();
            }
            this.ui.dispose();
            super.dispose();
        } finally {
            this.#disposing = false;
        }
    }
}

/**
 * Abstract base implementation of a fragment.
 * @see {@link IFragment}
 */
export abstract class AFragmentComponent extends AComponent implements IFragment {
    /**
     * The HTML document fragment.
     */
    protected _dom!: DocumentFragment;

    /**
     * Contains the child elements of this fragment.
     */
    protected _children: INodeComponent<Node>[] = [];

    /** @inheritdoc */
    public override readonly ComponentType: ComponentType = ComponentType.FRAGMENT;

    /** @inheritdoc */
    public get DOM(): DocumentFragment {
        return this._dom;
    }

    /** @inheritdoc */
    public get Children(): INodeComponent<Node>[] {
        return this._children.slice();
    }

    /** @inheritdoc */
    public get ElementChildren(): IIsElementComponent[] {
        return this._children.filter(
            (child) =>
                child.ComponentType === ComponentType.ELEMENT_WITH_CHILDREN || child.ComponentType === ComponentType.ELEMENT
        ) as IIsElementComponent[];
    }

    /** @inheritdoc */
    public append(...components: (INodeComponent<Node> | undefined | null)[]): this {
        // Avoid multiple unnecessary `remove` operations.
        const uniques = new Set(components.filter(e => e ?? e)) as Set<INodeComponent<Node>>;
        if (uniques.size === 0) {
            return this;
        }
        // It's unknown where the given components are possibly mounted so first remove them.
        for (const component of uniques) {
            component.Parent?.remove(component);
        }
        this._children.push(...(uniques));
        for (const component of uniques) {
            this._dom.appendChild(component.DOM);
        }
        return this;
    }

    /** @inheritdoc */
    public remove(...components: (INodeComponent<Node> | undefined | null)[]): this {
        // Empty this fragment.
        if (components.length === 0) {
            for (const component of this._children) {
                component.DOM.parentNode?.removeChild(component.DOM);
            }
            this._children.length = 0;
        } else {
            for (const component of new Set(components.filter(e => e ?? e)) as Set<INodeComponent<Node>>) {
                const index = this._children.indexOf(component);
                if (index !== -1) {
                    this._children.splice(index, 1);
                    component.DOM.parentNode?.removeChild(component.DOM);
                }
            }
        }
        return this;
    }

    /** @inheritdoc */
    public extract(to: INodeComponent<Node>[], ...components: (INodeComponent<Node> | undefined | null)[]): this {
        // Empty this fragment.
        if (components.length === 0) {
            to.push(...this._children);
            for (const component of this._children) {
                component.DOM.parentNode?.removeChild(component.DOM);
            }
            this._children.length = 0;
        } else {
            for (const component of new Set(components.filter(e => e ?? e)) as Set<INodeComponent<Node>>) {
                const index = this._children.indexOf(component);
                if (index !== -1) {
                    to.push(this._children.splice(index, 1)[0]);
                    component.DOM.parentNode?.removeChild(component.DOM);
                }
            }
        }
        return this;
    }

    /** @inheritdoc */
    public release(): { Fragment: DocumentFragment; Children: INodeComponent<Node>[]; } { // eslint-disable-line jsdoc/require-jsdoc
        /* eslint-disable jsdoc/require-jsdoc */
        const result = {
            Fragment: document.createDocumentFragment(),
            Children: this._children.splice(0)
        };
        /* eslint-enable */
        result.Fragment.append(...this._dom.childNodes);
        return result;
    }

    /** @inheritdoc */
    public clear(): this {
        for (const component of this._children) {
            component.DOM.parentNode?.removeChild(component.DOM);
            component.dispose();
        }
        this._children.length = 0;
        return this;
    }

    /**
     * \
     * \
     * __Note:__ This doesn't destroy/dispose the child components. If references to the child
     * components are stored elsewhere, they can be reused.
     * @inheritdoc
     * @see {@link IDisposable.dispose()}
     */
    public override dispose(): void {
        for (const component of this._children) {
            component.DOM.parentNode?.removeChild(component.DOM);
        }
        this._dom.replaceChildren();
        // @ts-expect-error ---
        this._dom = undefined;
        this._children.length = 0;
        // @ts-expect-error ---
        this._children = undefined;
        super.dispose();
    }
}

/**
 * Abstract base implementation of a component factory. Currently without any further functionality.
 * @see {@link IComponentFactory}
 */
export abstract class AComponentFactory<T extends IComponent> implements IComponentFactory<T> {
    /** @inheritdoc */
    public abstract setupComponent(component: T, data?: unknown): T;
}

/**
 * Abstract base implementation of an event bus.
 *
 * __Note:__ Avoid passing anonymous or unbound functions to `on()` or `once()` as this makes it
 * unnecessarily difficult to suspend, resume, etc. these listeners. In such cases, you'd have to
 * examine the result of `IEventBus.Listeners` to find the original function, e.g. to suspend or
 * remove a listener.
 *
 * Usually the following code is sufficient to create an instance of an event bus:
 * @example
 * ```typescript
 * // -- File `AppEventBus.ts` --
 * // First define an event map for all event types to be handled by the event bus.
 * interface SomeEventMap {
 *   "LoginSucceeded": boolean;
 *   "Obj": {
 *     "StringProp": string;
 *     "BooleanProp": boolean;
 *   };
 *   "Logout": undefined;
 * }
 *
 * class EventBus extends AEventBus<SomeEventMap> { }
 * // Exporting the instance makes it easy to use the event bus from anywhere, see below.
 * export const eb = new EventBus("AppEventBus");
 *
 *
 * // -- File `Module.ts` --
 * import { eb as AppEventBus } from "AppEventBus.js";
 *
 * // Use the event bus:
 * AppEventBus.on(...)
 * AppEventBus.emit(...)
 * AppEventBus.suspend(...)
 * AppEventBus.resume(...)
 * AppEventBus.allEvents(...)
 *
 *
 * // -- File `AppShutdown.ts` --
 * import { eb as AppEventBus } from "AppEventBus.js";
 *
 * // Shutting down the app, the event bus instance is no longer needed:
 * AppEventBus.dispose()
 * ```
 */
export class AEventBus<EventMap extends Record<keyof EventMap, AnyType>> implements IEventBus<EventMap> {
    protected static busRegistry = new Map<string, AEventBus<AnyObject>>();

    protected bus: INodeComponent<globalThis.Text, EventMap>;
    protected name: string;
    protected wrappedListeners: [(data: AnyType, event: EventBusEvent) => AnyType, (data: AnyType) => AnyType][] = [];

    /**
     * Create a new event bus instance.
     * @param name The unique name of the event bus. If an event bus instance with the same name
     * already exists, an error is thrown.
     */
    constructor(name: string) {
        if (AEventBus.busRegistry.has(name)) {
            throw new Error(`AEventBus: an event bus with the name '${name}' already exists.`);
        }
        this.name = name;
        this.bus = new Text<EventMap>(name + "-EventBus");
        AEventBus.busRegistry.set(this.name, this);
    }

    /**
     * Returns a copy of the map which holds all active event bus instances.
     */
    public static get Instances(): Map<string, AEventBus<AnyObject>> {
        return new Map(AEventBus.busRegistry);
    }

    /** @inheritdoc */
    public get Name(): string {
        return this.name;
    }

    /** @inheritdoc */
    public get Listeners(): IEventListener[] {
        return this.bus.Listeners;
    }

    /** @inheritdoc */
    public emit<K extends keyof EventMap>(type: K, eventData?: EventMap[K]): this {
        this.dispatch(type, eventData, false);
        return this;
    }

    /** @inheritdoc */
    public dispatch<K extends keyof EventMap>(type: K, eventData?: EventMap[K], cancelable: boolean = false): boolean {
        return this.bus.dispatch(new CustomEvent(<string>type, { cancelable: cancelable, detail: eventData })); // eslint-disable-line jsdoc/require-jsdoc
    }

    /** @inheritdoc */
    public on<K extends keyof EventMap>(type: K, listener: (eventData: EventMap[K], event: EventBusEvent) => AnyType): this {
        /**
         * Wraps the original listener function. This is the function that is registered in the
         * internal event listener list of `this.bus`. When called, `wrappedListener` calls the
         * original listener function given and passes back only the member `detail` of the custom
         * event emitted by `this.emit()` or `this.dispatch()`. Additionally an object which allows
         * to cancel the event and also stop its further propagation is passed to the original
         * listener.
         * @param ev The custom event created by `this.emit()` or `this.dispatch()`.
         */
        const wrappedListener = (ev: CustomEvent<EventMap[K]>): AnyType => {
            listener(
                ev.detail,
                {
                    /* eslint-disable jsdoc/require-jsdoc */
                    Canceled: ev.defaultPrevented,
                    cancel: () => ev.preventDefault(),
                    stopPropagation: () => ev.stopImmediatePropagation()
                    /* eslint-enable */
                }
            );
        };
        this.wrappedListeners.push([listener, wrappedListener]);
        this.bus.on(type, wrappedListener);
        return this;
    }

    /** @inheritdoc */
    public once<K extends keyof EventMap>(type: K, listener: (eventData: EventMap[K], event: EventBusEvent) => AnyType): this {
        // eslint-disable-next-line jsdoc/require-param
        /** @see `wrappedListener` in {@link AEventBus.on()} */
        const wrappedListener = (ev: CustomEvent<EventMap[K]>): AnyType => {
            listener(
                ev.detail,
                {
                    /* eslint-disable jsdoc/require-jsdoc */
                    Canceled: ev.defaultPrevented,
                    cancel: () => ev.preventDefault(),
                    stopPropagation: () => ev.stopImmediatePropagation()
                    /* eslint-enable */
                }
            );
            this.off(type, listener);
        };
        this.wrappedListeners.push([listener, wrappedListener]);
        this.bus.once(type, wrappedListener);
        return this;
    }

    /** @inheritdoc */
    public off<K extends keyof EventMap>(type: K, listener: (eventData: EventMap[K], event: EventBusEvent) => AnyType): this {
        const index = this.wrappedListeners.findIndex(e => e[0] === listener);
        if (index !== -1) {
            this.bus.off(type, this.wrappedListeners[index][1]);
            this.wrappedListeners.splice(index, 1);
        }
        return this;
    }

    /** @inheritdoc */
    public suspend<K extends keyof EventMap>(type: K, listener: (eventData: EventMap[K]) => AnyType): this {
        const index = this.indexOfEventListener(listener, false);
        if (index !== -1) {
            this.bus.suspend(type, this.wrappedListeners[index][1]);
        }
        return this;
    }

    /** @inheritdoc */
    public resume<K extends keyof EventMap>(type: K, listener: (eventData: EventMap[K]) => AnyType): this {
        const index = this.indexOfEventListener(listener, true);
        if (index !== -1) {
            this.bus.resume(type, this.wrappedListeners[index][1]);
        }
        return this;
    }

    /** @inheritdoc */
    public allEvents(mode: ALL_EVENTS): this {
        this.bus.allEvents(mode);
        return this;
    }

    /** @inheritdoc */
    public dispose(): this {
        this.bus.dispose();
        AEventBus.busRegistry.delete(this.name);
        // @ts-expect-error ---
        this.bus = undefined;
        return this;
    }

    /**
     * Searches a wrapped event listener in the internal list of event listeners.
     * @param listener The orginal listener tied to the wrapped listener which is being sought.
     * @param suspended The `Suspended` state of the listener.
     * @returns The index of the listener found or `-1` if the listener couldn't be found.
     */
    protected indexOfEventListener<K extends keyof EventMap>(listener: (eventData: EventMap[K]) => AnyType, suspended: boolean): number {
        return this.wrappedListeners.findIndex(wrapped => {
            return wrapped[0] === listener
                && this.bus.Listeners.findIndex(listeners => {
                    return listeners.Listener === wrapped[1] && listeners.Suspended === suspended;
                }) !== -1;
        });
    }
}
