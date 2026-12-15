using System.Windows;
using SabriOil.Core;
using SabriOil.Core.Models;
using SabriOil.Core.Services;

namespace SabriOil.App.Dialogs;

public partial class CustomerDialog : Window
{
    private readonly Customer _customer;

    public CustomerDialog(Customer? existing)
    {
        InitializeComponent();
        _customer = existing ?? new Customer();
        NameBox.Text = _customer.Name;
        PhoneBox.Text = _customer.Phone;
        WhatsappBox.Text = _customer.Whatsapp;
        NotesBox.Text = _customer.Notes;
        Loaded += (_, _) => NameBox.Focus();
    }

    private void Save_Click(object sender, RoutedEventArgs e)
    {
        _customer.Name = NameBox.Text;
        _customer.Phone = PhoneBox.Text;
        _customer.Whatsapp = WhatsappBox.Text;
        _customer.Notes = string.IsNullOrWhiteSpace(NotesBox.Text) ? null : NotesBox.Text.Trim();
        try
        {
            using var db = AppDb.Create();
            Repo.SaveCustomer(db, _customer);
            DialogResult = true;
        }
        catch (Exception ex) when (ex is DuplicateException or ArgumentException)
        {
            MessageBox.Show(ex.Message, "تنبيه", MessageBoxButton.OK, MessageBoxImage.Warning);
        }
    }
}
