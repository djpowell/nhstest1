# Plain-text email example

The server uses MimeKit to construct a message without sending it. To add the package to the server project:

```powershell
dotnet add Server/Server.csproj package MimeKit
```

Call the example from server code to write the placeholder message:

```csharp
Server.PlainTextEmailExample.WriteToFile("message.eml");
```

The output contains the email headers and MIME-encoded plain-text body. The `.eml` extension is optional; `.txt` also works. Writing to an existing path replaces its contents.