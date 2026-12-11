# issue: useController disabled field is included in handleSubmit data after reset() (since 7.75.0)

### Version Number

7.92.0 (last good: 7.74.0, first bad: 7.75.0)

### Codesandbox/Expo snack

https://stackblitz.com/github/thiagotognoli/rhf-controller-disabled-reset

### Steps to reproduce

```jsx
function Input({ control, name, disabled }) {
  const { field } = useController({ control, name, disabled });
  return <input {...field} />;
}

export default function App() {
  const { control, reset, handleSubmit } = useForm({
    defaultValues: { a: "x", b: "y" },
  });
  const [submitted, setSubmitted] = useState("");

  return (
    <form onSubmit={handleSubmit((data) => setSubmitted(JSON.stringify(data)))}>
      <Input control={control} name="a" disabled />
      <Input control={control} name="b" />
      <button type="button" onClick={() => reset({ a: "x2", b: "y2" })}>reset</button>
      <button type="submit">submit</button>
      <output>{submitted}</output>
    </form>
  );
}
```

1. Click "submit": `{"b":"y"}`, the disabled field is left out. Fine.
2. Click "reset", then "submit".
3. The data is now `{"a":"x2","b":"y2"}`.

### Expected behaviour

`a` is still disabled after `reset()` (the `disabled` prop never changes), so the submitted data should be `{"b":"y2"}`, as it is on 7.74.0.

We hit this through react-admin: its edit forms call `reset()` when the record loads, so every disabled input of an edit form started going into the save payload after upgrading.

Bisecting the dist: removing the `isRoot &&` condition that #13398 added to `shouldRenderFormState` makes the repro pass again on 7.92.0. I'm not suggesting that as the fix, just pointing at where the behaviour changed.

### What browsers are you seeing the problem on?

Chrome

### Relevant log output

```shell
- Expected
+ Received

  {
+   "a": "x2",
    "b": "y2",
  }
```

### Code of Conduct

- [x] I agree to follow this project's Code of Conduct
